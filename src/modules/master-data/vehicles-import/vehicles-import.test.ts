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
mock.module("@/lib/cache", () => ({
  getCached: mock(() => Promise.resolve(null)),
  setCached: mock(() => Promise.resolve()),
  invalidateCacheNamespace: mockInvalidateCacheNamespace,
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
          return Object.assign(p, {
            limit: () => p,
          });
        },
      }),
    };
  }),
  insert: () => ({
    values: (vals: { plateNumber: string; vehicleType: string; vehicleCategoryId: string }) => ({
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
    mockFindVehicleResult = null;
    mockFindCategoryResult = null;
    mockFindSupplierResult = null;
  });

  it("successfully imports vehicles", async () => {
    mockFindCategoryResult = { id: "cat-1", name: "DTT BU" };
    mockFindSupplierResult = { id: "supp-1", name: "PT Tarabatuh Manunggal" };

    const headers = [
      "Nopol Kendaraan",
      "Tipe Kendaraan",
      "Kategori Kendaraan",
      "Kapasitas (ton)",
      "Panjang (cm)",
      "Lebar (cm)",
      "Tinggi (cm)",
      "Nama Pemasok",
    ];
    const data = [
      {
        "Nopol Kendaraan": "B 9898 AKK",
        "Tipe Kendaraan": "External",
        "Kategori Kendaraan": "DTT BU",
        "Kapasitas (ton)": "25",
        "Panjang (cm)": "640",
        "Lebar (cm)": "235",
        "Tinggi (cm)": "170",
        "Nama Pemasok": "PT Tarabatuh Manunggal",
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
    // 640 * 235 * 170 / 1,000,000 = 25.568
    expect(mockInsertVehicle.mock.calls[0]?.[0]?.volume).toBe("25.568");
    expect(mockAuditLog).toHaveBeenCalledTimes(1);
    expect(mockInvalidateCacheNamespace).toHaveBeenCalledWith("mdcache:vehicles:*");
  });
});
