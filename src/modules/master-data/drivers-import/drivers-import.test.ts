import { describe, it, expect, beforeEach, mock } from "bun:test";

let mockFindDriverResult: unknown = null;

const mockInsertDriver = mock((vals: { code: string; name: string }) =>
  Promise.resolve({
    id: "new-driver-uuid",
    code: vals.code,
    name: vals.name,
    isActive: true,
  }),
);

const mockAuditLog = mock(() => Promise.resolve());
mock.module("@/modules/audit/audit.service", () => ({
  auditService: { log: mockAuditLog },
}));

const mockInvalidateCacheNamespace = mock((_pattern: string) => Promise.resolve());
const mockInvalidateCascadeCache = mock((_entity: string) => Promise.resolve());
mock.module("@/lib/cache", () => ({
  getCached: mock(() => Promise.resolve(null)),
  setCached: mock(() => Promise.resolve()),
  invalidateCacheNamespace: mockInvalidateCacheNamespace,
  invalidateCascadeCache: mockInvalidateCascadeCache,
}));

const mockDb = {
  transaction: (callback: (tx: unknown) => Promise<unknown>) => callback(mockDb),
  select: mock((_fields?: unknown) => {
    return {
      from: () => ({
        where: () => Promise.resolve(mockFindDriverResult ? [mockFindDriverResult] : []),
      }),
    };
  }),
  insert: () => ({
    values: (vals: { code: string; name: string }) => ({
      returning: () => Promise.resolve([mockInsertDriver(vals)]),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { driversImportService } = await import("./drivers-import.service");
const { exportToExcel } = await import("../bulk/bulk.utils");

describe("driversImportService", () => {
  beforeEach(() => {
    mockDb.select.mockClear();
    mockInsertDriver.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
    mockFindDriverResult = null;
  });

  it("successfully imports drivers", async () => {
    const headers = ["Kode ID Sopir", "Nama Sopir"];
    const data = [
      {
        "Kode ID Sopir": "9001",
        "Nama Sopir": "Baban Firmansyah",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    const result = await driversImportService({
      fileBuffer: buffer,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.imported).toBe(1);
    expect(mockInsertDriver).toHaveBeenCalledTimes(1);
    expect(mockAuditLog).toHaveBeenCalledTimes(1);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("drivers");
  });

  it("throws BadRequestError on empty file", async () => {
    const buffer = await exportToExcel("Sheet1", [], []);
    await expect(
      driversImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_FILE_FORMAT");
  });

  it("throws InvalidImportDataError on schema validation failure", async () => {
    const headers = ["Kode ID Sopir", "Nama Sopir"];
    const data = [
      {
        "Kode ID Sopir": "",
        "Nama Sopir": "",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);
    await expect(
      driversImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });

  it("throws InvalidImportDataError on in-file duplicate", async () => {
    const headers = ["Kode ID Sopir", "Nama Sopir"];
    const data = [
      { "Kode ID Sopir": "D1", "Nama Sopir": "Driver One" },
      { "Kode ID Sopir": "D1", "Nama Sopir": "Driver Two" },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);
    await expect(
      driversImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });

  it("throws InvalidImportDataError on DB duplicate", async () => {
    mockFindDriverResult = { id: "existing-uuid", code: "D1", name: "Driver One" };
    const headers = ["Kode ID Sopir", "Nama Sopir"];
    const data = [{ "Kode ID Sopir": "D1", "Nama Sopir": "Driver One" }];
    const buffer = await exportToExcel("Sheet1", headers, data);
    await expect(
      driversImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });
});
