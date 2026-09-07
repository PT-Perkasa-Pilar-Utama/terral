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
    mockInvalidateCascadeCache.mockClear();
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
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("materials");
  });

  it("throws INVALID_IMPORT_DATA if sheet contains duplicate codes", async () => {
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
        "Nama Barang/Jasa": "Abu Batu 2",
        Kategori: "Material Batu",
        "Satuan Standar": "ton",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    await expect(
      materialsImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });

  it("throws INVALID_IMPORT_DATA if code already exists in database (case-insensitive)", async () => {
    mockFindMaterialsResult = [
      { id: "mat-1", code: "BMI-001", name: "Abu Batu" } as unknown as MaterialRow,
    ];

    const headers = ["Kode", "Nama Barang/Jasa", "Kategori", "Satuan Standar"];
    const data = [
      {
        Kode: "bmi-001",
        "Nama Barang/Jasa": "Abu Batu 2",
        Kategori: "Material Batu",
        "Satuan Standar": "ton",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    await expect(
      materialsImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });
  it("throws INVALID_IMPORT_DATA if sheet contains duplicate names", async () => {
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
        "Nama Barang/Jasa": "Abu Batu",
        Kategori: "Material Batu",
        "Satuan Standar": "ton",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    await expect(
      materialsImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });

  it("throws INVALID_IMPORT_DATA if name already exists in database (case-insensitive)", async () => {
    mockFindMaterialsResult = [
      { id: "mat-1", code: "BMI-999", name: "Abu Batu" } as unknown as MaterialRow,
    ];

    const headers = ["Kode", "Nama Barang/Jasa", "Kategori", "Satuan Standar"];
    const data = [
      {
        Kode: "BMI-001",
        "Nama Barang/Jasa": "abu batu",
        Kategori: "Material Batu",
        "Satuan Standar": "ton",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    await expect(
      materialsImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });

  it("treats names differing only by internal whitespace as duplicates", async () => {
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
        "Nama Barang/Jasa": "Abu   Batu",
        Kategori: "Material Batu",
        "Satuan Standar": "ton",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    const promise = materialsImportService({
      fileBuffer: buffer,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    await expect(promise).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });

  it("throws INVALID_IMPORT_DATA if schema validation fails (e.g. code too long)", async () => {
    const headers = ["Kode", "Nama Barang/Jasa", "Kategori", "Satuan Standar"];
    const data = [
      {
        Kode: "THIS_CODE_IS_WAY_TOO_LONG_AND_EXCEEDS_MAX",
        "Nama Barang/Jasa": "Abu Batu",
        Kategori: "Material Batu",
        "Satuan Standar": "ton",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    await expect(
      materialsImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });

  it("throws a merged INVALID_IMPORT_DATA for mixed validation and duplicate conflicts", async () => {
    mockFindMaterialsResult = [
      { id: "mat-1", code: "BMI-999", name: "Abu Batu" } as unknown as MaterialRow,
    ];

    const headers = ["Kode", "Nama Barang/Jasa", "Kategori", "Satuan Standar"];
    const data = [
      {
        Kode: "THIS_CODE_IS_WAY_TOO_LONG_AND_EXCEEDS_MAX",
        "Nama Barang/Jasa": "Valid Name",
        Kategori: "Material Batu",
        "Satuan Standar": "ton",
      },
      {
        Kode: "BMI-002",
        "Nama Barang/Jasa": "Abu Batu", // db duplicate
        Kategori: "Material Batu",
        "Satuan Standar": "ton",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    await expect(
      materialsImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });

  it("normalizes default unit (Satuan Standar) values case-insensitively", async () => {
    mockFindMaterialsResult = [];
    const headers = ["Kode", "Nama Barang/Jasa", "Kategori", "Satuan Standar"];
    const data = [
      {
        Kode: "BMI-001",
        "Nama Barang/Jasa": "Abu Batu",
        Kategori: "Material Batu",
        "Satuan Standar": "Ton", // should be coerced to 'ton'
      },
      {
        Kode: "BMI-002",
        "Nama Barang/Jasa": "Pasir",
        Kategori: "Material Batu",
        "Satuan Standar": "M3", // should be coerced to 'm3'
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    const result = await materialsImportService({
      fileBuffer: buffer,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.imported).toBe(2);
    expect(mockInsertMaterial).toHaveBeenCalledWith(
      expect.objectContaining({ defaultUnit: "ton" }),
    );
    expect(mockInsertMaterial).toHaveBeenCalledWith(expect.objectContaining({ defaultUnit: "m3" }));
  });
});
