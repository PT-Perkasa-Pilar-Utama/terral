import { describe, it, expect, beforeEach, mock } from "bun:test";
import { categories, suppliers } from "@/db/schema";

let mockFindVehicleResult: unknown = null;
let mockFindCategoryResult: unknown = null;
let mockFindSupplierResult: unknown = null;

const mockInsertVehicle = mock(
  (vals: {
    plateNumber: string;
    vehicleType: string;
    vehicleCategoryId: string;
    volume?: string | null;
  }) =>
    Promise.resolve({
      id: "new-veh-uuid",
      plateNumber: vals.plateNumber,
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
      from: (table: unknown) => ({
        where: () => {
          let res: unknown[] = [];
          if (table === categories) {
            res = mockFindCategoryResult ? [mockFindCategoryResult] : [];
          } else if (table === suppliers) {
            res = mockFindSupplierResult ? [mockFindSupplierResult] : [];
          } else {
            res = mockFindVehicleResult ? [mockFindVehicleResult] : [];
          }
          const p = Promise.resolve(res);
          const mockQuery = Object.assign(p, {
            limit: () => mockQuery,
            orderBy: () => mockQuery,
          });
          return mockQuery;
        },
      }),
    };
  }),
  insert: () => ({
    values: (vals: {
      plateNumber: string;
      vehicleType: string;
      vehicleCategoryId: string;
      volume?: string | null;
    }) => ({
      returning: () => Promise.resolve([mockInsertVehicle(vals)]),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { vehiclesImportService } = await import("./vehicles-import.service");
const { exportToExcel } = await import("../bulk/bulk.utils");

describe("vehiclesImportService", () => {
  beforeEach(() => {
    mockDb.select.mockClear();
    mockInsertVehicle.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
    mockFindVehicleResult = null;
    mockFindCategoryResult = null;
    mockFindSupplierResult = null;
  });

  it("successfully imports vehicles", async () => {
    mockFindCategoryResult = { id: "cat-1", name: "Tronton" };
    mockFindSupplierResult = { id: "supp-1", name: "PT Tarabatuh Manunggal" };

    const headers = [
      "Nopol Kendaraan",
      "Jenis Kendaraan",
      "Kategori Kendaraan",
      "Kapasitas (ton)",
      "P (CM)",
      "L (CM)",
      "T (CM)",
      "Volume (M3)",
      "Nama Pemasok Kendaraan",
    ];
    const data = [
      {
        "Nopol Kendaraan": "B 1234 CD",
        "Jenis Kendaraan": "external",
        "Kategori Kendaraan": "Tronton",
        "Kapasitas (ton)": "15",
        "P (CM)": "640",
        "L (CM)": "235",
        "T (CM)": "170",
        "Volume (M3)": "25.56",
        "Nama Pemasok Kendaraan": "PT Tarabatuh Manunggal",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    const result = await vehiclesImportService({
      fileBuffer: buffer,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });
    expect(result.imported).toBe(1);
    expect(mockInsertVehicle).toHaveBeenCalledTimes(1);
    expect(mockAuditLog).toHaveBeenCalledTimes(1);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("vehicles");
  });

  it("throws BadRequestError on empty file", async () => {
    const buffer = await exportToExcel("Sheet1", [], []);
    await expect(
      vehiclesImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_FILE_FORMAT");
  });

  it("throws InvalidImportDataError on schema validation failure", async () => {
    const headers = ["Nopol Kendaraan", "Jenis Kendaraan"];
    const data = [{ "Nopol Kendaraan": "", "Jenis Kendaraan": "invalid" }];
    const buffer = await exportToExcel("Sheet1", headers, data);
    await expect(
      vehiclesImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });

  it("throws InvalidImportDataError on supplier validation error for external vehicle", async () => {
    const headers = [
      "Nopol Kendaraan",
      "Jenis Kendaraan",
      "Kategori Kendaraan",
      "Nama Pemasok Kendaraan",
    ];
    const data = [
      {
        "Nopol Kendaraan": "B 1234 CD",
        "Jenis Kendaraan": "external",
        "Kategori Kendaraan": "Tronton",
        "Nama Pemasok Kendaraan": "", // empty for external
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);
    await expect(
      vehiclesImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });

  it("throws InvalidImportDataError on DB duplicate plate including inactive plate", async () => {
    mockFindVehicleResult = { id: "existing-uuid", plateNumber: "B 1234 CD", isActive: false };
    const headers = ["Nopol Kendaraan", "Jenis Kendaraan", "Kategori Kendaraan"];
    const data = [
      {
        "Nopol Kendaraan": "B 1234 CD",
        "Jenis Kendaraan": "internal",
        "Kategori Kendaraan": "Tronton",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);
    await expect(
      vehiclesImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });
});
