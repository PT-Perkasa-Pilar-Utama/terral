import { describe, it, expect, beforeEach, mock } from "bun:test";
import { categories } from "@/db/schema";

let mockFindSupplierResult: unknown = null;
let mockFindCategoryResult: unknown = null;

const mockInsertSupplier = mock(
  (vals: { code: string; name: string; inisial: string; categoryId: string }) =>
    Promise.resolve({
      id: "new-supp-uuid",
      code: vals.code,
      name: vals.name,
      inisial: vals.inisial,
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
          } else {
            res = mockFindSupplierResult ? [mockFindSupplierResult] : [];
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
    values: (vals: { code: string; name: string; inisial: string; categoryId: string }) => ({
      returning: () => Promise.resolve([mockInsertSupplier(vals)]),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { suppliersImportService } = await import("./suppliers-import.service");
const { exportToExcel } = await import("../bulk/bulk.utils");

describe("suppliersImportService", () => {
  beforeEach(() => {
    mockDb.select.mockClear();
    mockInsertSupplier.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
    mockFindSupplierResult = null;
    mockFindCategoryResult = null;
  });

  it("successfully imports suppliers", async () => {
    mockFindCategoryResult = { id: "cat-1", name: "Perusahaan" };

    const headers = ["Nama Pemasok", "Kategori Pemasok", "Inisial Pemasok"];
    const data = [
      {
        "Nama Pemasok": "PT Tarabatuh Manunggal",
        "Kategori Pemasok": "Perusahaan",
        "Inisial Pemasok": "TTM",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    const result = await suppliersImportService({
      fileBuffer: buffer,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });
    expect(result.imported).toBe(1);
    expect(mockInsertSupplier).toHaveBeenCalledTimes(1);
    expect(mockAuditLog).toHaveBeenCalledTimes(1);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("suppliers");
  });

  it("throws BadRequestError on empty file", async () => {
    const buffer = await exportToExcel("Sheet1", [], []);
    await expect(
      suppliersImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_FILE_FORMAT");
  });

  it("throws InvalidImportDataError on schema validation failure", async () => {
    const headers = ["Nama Pemasok", "Kategori Pemasok", "Inisial Pemasok"];
    const data = [
      {
        "Nama Pemasok": "",
        "Kategori Pemasok": "",
        "Inisial Pemasok": "",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);
    await expect(
      suppliersImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });

  it("throws InvalidImportDataError on in-file duplicate name", async () => {
    const headers = ["Nama Pemasok", "Kategori Pemasok", "Inisial Pemasok"];
    const data = [
      { "Nama Pemasok": "PT A", "Kategori Pemasok": "Perusahaan", "Inisial Pemasok": "A" },
      { "Nama Pemasok": "PT A", "Kategori Pemasok": "Perusahaan", "Inisial Pemasok": "B" },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);
    await expect(
      suppliersImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });

  it("throws InvalidImportDataError on category not found", async () => {
    mockFindCategoryResult = null; // category not found
    const headers = ["Nama Pemasok", "Kategori Pemasok", "Inisial Pemasok"];
    const data = [
      { "Nama Pemasok": "PT A", "Kategori Pemasok": "NonExistent", "Inisial Pemasok": "A" },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);
    await expect(
      suppliersImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });

  it("throws InvalidImportDataError on DB duplicate name", async () => {
    mockFindCategoryResult = { id: "cat-1", name: "Perusahaan" };
    mockFindSupplierResult = { id: "existing-uuid", name: "PT A", code: "SUPP0001", inisial: "A" };
    const headers = ["Nama Pemasok", "Kategori Pemasok", "Inisial Pemasok"];
    const data = [
      { "Nama Pemasok": "PT A", "Kategori Pemasok": "Perusahaan", "Inisial Pemasok": "A" },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);
    await expect(
      suppliersImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });
});
