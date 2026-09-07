import { describe, it, expect, beforeEach, mock } from "bun:test";
import type { LocationRow } from "@/db/schema";

let mockFindLocationByCodeResult: LocationRow | null = null;
let mockFindLocationByNameResult: LocationRow | null = null;

const mockInsertLocation = mock((vals: { code: string; name: string; type: string }) =>
  Promise.resolve({
    id: "new-loc-uuid",
    code: vals.code,
    name: vals.name,
    type: vals.type,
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
  select: mock(() => {
    return {
      from: () => ({
        where: () =>
          Promise.resolve(
            mockFindLocationByCodeResult || mockFindLocationByNameResult
              ? [mockFindLocationByCodeResult || mockFindLocationByNameResult]
              : [],
          ),
      }),
    };
  }),
  insert: () => ({
    values: (vals: {
      code: string;
      name: string;
      type: "origin" | "destination" | "bidirectional";
    }) => ({
      returning: () => Promise.resolve([mockInsertLocation(vals)]),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { locationsImportService } = await import("./locations-import.service");
const { exportToExcel } = await import("../bulk/bulk.utils");

describe("locationsImportService", () => {
  beforeEach(() => {
    mockDb.select.mockClear();
    mockInsertLocation.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
    mockFindLocationByCodeResult = null;
    mockFindLocationByNameResult = null;
  });

  it("successfully imports locations", async () => {
    const headers = ["Kode Lokasi", "Nama Lokasi"];
    const data = [
      {
        "Kode Lokasi": "CIAN",
        "Nama Lokasi": "Cianjur",
      },
      {
        "Kode Lokasi": "CIAW",
        "Nama Lokasi": "Ciawi",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    const result = await locationsImportService({
      fileBuffer: buffer,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.imported).toBe(2);
    expect(mockInsertLocation).toHaveBeenCalledTimes(2);
    expect(mockAuditLog).toHaveBeenCalledTimes(2);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("locations");
  });

  it("throws BadRequestError on empty file", async () => {
    const buffer = await exportToExcel("Sheet1", [], []);
    await expect(
      locationsImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_FILE_FORMAT");
  });

  it("throws InvalidImportDataError on in-file duplicate", async () => {
    const headers = ["Kode Lokasi", "Nama Lokasi"];
    const data = [
      { "Kode Lokasi": "CIAN", "Nama Lokasi": "Cianjur" },
      { "Kode Lokasi": "CIAN", "Nama Lokasi": "Cianjur Baru" },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);
    await expect(
      locationsImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });

  it("throws InvalidImportDataError on DB duplicate code", async () => {
    mockFindLocationByCodeResult = {
      id: "loc-1",
      code: "CIAN",
      name: "Cianjur",
      type: "origin",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const headers = ["Kode Lokasi", "Nama Lokasi"];
    const data = [
      {
        "Kode Lokasi": "CIAN",
        "Nama Lokasi": "Cianjur Baru",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    await expect(
      locationsImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });
});
