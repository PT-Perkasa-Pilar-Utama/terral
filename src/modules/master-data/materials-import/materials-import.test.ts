/* eslint-disable unicorn/no-thenable */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import type { MaterialRow } from "@/db/schema";

let mockFindMaterialsResult: MaterialRow[] = [];

const mockInsertMaterial = mock(
  (vals: { code: string; name: string; category: string; defaultUnit: "ton" | "m3" | "RIT" }) =>
    Promise.resolve([
      {
        id: "new-material-uuid",
        code: vals.code,
        name: vals.name,
        category: vals.category,
        defaultUnit: vals.defaultUnit,
        isActive: true,
      },
    ]),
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
  select: mock(() => {
    return {
      from: () => ({
        where: () => ({
          limit: (_n: number) => {
            // This is findCategoryByTypeAndNameOrId
            return Promise.resolve([
              { id: "cat-uuid", type: "material", name: "Material Batu", isActive: true },
            ]);
          },
          then: (resolve: (val: unknown) => void) => {
            // This is findMaterialsByCodes
            return Promise.resolve(mockFindMaterialsResult).then(resolve);
          },
        }),
      }),
    };
  }),
  insert: () => ({
    values: (vals: {
      code: string;
      name: string;
      category: string;
      defaultUnit: "ton" | "m3" | "RIT";
    }) => ({
      returning: () => mockInsertMaterial(vals),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

// Load the service AFTER mocking
const { materialsImportService } = await import("./materials-import.service");
const { exportToExcel } = await import("../bulk/bulk.utils");

describe("materialsImportService", () => {
  beforeEach(() => {
    mockDb.select.mockClear();
    mockInsertMaterial.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockFindMaterialsResult = [];
  });

  it("successfully imports valid materials list and logs audit trail per material", async () => {
    mockFindMaterialsResult = [];

    const headers = ["Kode", "Nama Barang/Jasa", "Kategori", "Satuan Standar"];
    const data = [
      {
        Kode: "BMI-001",
        "Nama Barang/Jasa": "Abu Batu",
        Kategori: "Material Batu",
        "Satuan Standar": "ton",
      },
      {
        Kode: "BMI-002",
        "Nama Barang/Jasa": "Batu Pecah",
        Kategori: "Material Batu",
        "Satuan Standar": "m3",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    const result = await materialsImportService({
      fileBuffer: buffer,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.imported).toBe(2);
    expect(mockInsertMaterial).toHaveBeenCalledTimes(2);
    expect(mockAuditLog).toHaveBeenCalledTimes(2);
    expect(mockInvalidateCacheNamespace).toHaveBeenCalledWith("mdcache:materials:*");
  });

  it("throws DUPLICATE_IMPORT_DATA if sheet contains duplicate codes", async () => {
    const headers = ["Kode", "Nama Barang/Jasa", "Kategori", "Satuan Standar"];
    const data = [
      {
        Kode: "BMI-001",
        "Nama Barang/Jasa": "Abu Batu",
        Kategori: "Material Batu",
        "Satuan Standar": "ton",
      },
      {
        Kode: "BMI-001",
        "Nama Barang/Jasa": "Abu Batu",
        Kategori: "Material Batu",
        "Satuan Standar": "ton",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    expect(
      materialsImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "DUPLICATE_IMPORT_DATA");
  });

  it("throws DUPLICATE_IMPORT_DATA if code already exists in database (case-insensitive)", async () => {
    mockFindMaterialsResult = [
      { id: "mat-1", code: "BMI-001", name: "Abu Batu" } as unknown as MaterialRow,
    ];

    const headers = ["Kode", "Nama Barang/Jasa", "Kategori", "Satuan Standar"];
    const data = [
      {
        Kode: "bmi-001",
        "Nama Barang/Jasa": "Abu Batu",
        Kategori: "Material Batu",
        "Satuan Standar": "ton",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    expect(
      materialsImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "DUPLICATE_IMPORT_DATA");
  });
});
