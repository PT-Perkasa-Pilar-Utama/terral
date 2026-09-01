import { describe, it, expect, beforeEach, mock } from "bun:test";
import type { CategoryRow } from "@/db/schema";

let mockFindCategoryResult: CategoryRow | null = null;

const mockInsertCategory = mock((vals: { type: string; name: string }) =>
  Promise.resolve([
    {
      id: "new-category-uuid",
      type: vals.type,
      name: vals.name,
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
          limit: () => Promise.resolve(mockFindCategoryResult ? [mockFindCategoryResult] : []),
        }),
      }),
    };
  }),
  insert: () => ({
    values: (vals: { type: string; name: string }) => ({
      returning: () => mockInsertCategory(vals),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

// Load service after mocking
const { categoriesImportService } = await import("./categories-import.service");
const { exportToExcel } = await import("../bulk/bulk.utils");

describe("categoriesImportService", () => {
  beforeEach(() => {
    mockDb.select.mockClear();
    mockInsertCategory.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
    mockFindCategoryResult = null;
  });

  it("successfully imports valid categories list and logs audit trail per category", async () => {
    const headers = ["Jenis Kategori", "Nama Kategori"];
    const data = [
      {
        "Jenis Kategori": "Pelanggan",
        "Nama Kategori": "Gabungan",
      },
      {
        "Jenis Kategori": "customer",
        "Nama Kategori": "Eceran",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    const result = await categoriesImportService({
      fileBuffer: buffer,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.imported).toBe(2);
    expect(mockInsertCategory).toHaveBeenCalledTimes(2);
    expect(mockInsertCategory).toHaveBeenCalledWith({
      type: "customer",
      name: "GABUNGAN",
      isActive: true,
    });
    expect(mockInsertCategory).toHaveBeenCalledWith({
      type: "customer",
      name: "ECERAN",
      isActive: true,
    });
    expect(mockAuditLog).toHaveBeenCalledTimes(2);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("categories");
  });

  it("throws INVALID_IMPORT_DATA if sheet contains duplicate types and names", async () => {
    const headers = ["Jenis Kategori", "Nama Kategori"];
    const data = [
      {
        "Jenis Kategori": "Pelanggan",
        "Nama Kategori": "Gabungan",
      },
      {
        "Jenis Kategori": "customer",
        "Nama Kategori": "Gabungan",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    await expect(
      categoriesImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });

  it("throws INVALID_IMPORT_DATA if name and type already exists in database (case-insensitive)", async () => {
    mockFindCategoryResult = {
      id: "cat-1",
      type: "customer",
      name: "Gabungan",
      isActive: true,
    } as CategoryRow;

    const headers = ["Jenis Kategori", "Nama Kategori"];
    const data = [
      {
        "Jenis Kategori": "customer",
        "Nama Kategori": "gabungan",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    await expect(
      categoriesImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });

  it("throws INVALID_IMPORT_DATA if validation fails (e.g. invalid type)", async () => {
    const headers = ["Jenis Kategori", "Nama Kategori"];
    const data = [
      {
        "Jenis Kategori": "Invalid Type",
        "Nama Kategori": "Gabungan",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    await expect(
      categoriesImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });
});
