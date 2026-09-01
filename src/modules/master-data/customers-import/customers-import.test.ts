/* eslint-disable unicorn/no-thenable */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import type { CustomerRow } from "@/db/schema";

let mockFindCustomersResult: CustomerRow[] = [];
let mockLastCustomerCode: string | null = null;
let mockGeneratedCodes: string[] = [];
let generatedCodeIndex = 0;

const mockInsertCustomer = mock(
  (vals: { code: string; name: string; inisial: string; category: string }) =>
    Promise.resolve([
      {
        id: "new-customer-uuid",
        code: vals.code,
        name: vals.name,
        inisial: vals.inisial,
        category: vals.category,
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
          orderBy: () => ({
            limit: (_n: number) => {
              // This is getNextCustomerCode
              const code = mockGeneratedCodes[generatedCodeIndex] ?? mockLastCustomerCode;
              generatedCodeIndex++;
              return Promise.resolve(code ? [{ code }] : []);
            },
          }),
          limit: (_n: number) => {
            // This is findCategoryByTypeAndNameOrId
            return Promise.resolve([
              { id: "cat-uuid", type: "customer", name: "Perusahaan", isActive: true },
            ]);
          },
          then: (resolve: (val: unknown) => void) => {
            // This is findCustomersByNames
            return Promise.resolve(mockFindCustomersResult).then(resolve);
          },
        }),
      }),
    };
  }),
  insert: () => ({
    values: (vals: { code: string; name: string; inisial: string; category: string }) => ({
      returning: () => mockInsertCustomer(vals),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

// Load the service AFTER mocking
const { customersImportService } = await import("./customers-import.service");
const { exportToExcel } = await import("../bulk/bulk.utils");

describe("customersImportService", () => {
  beforeEach(() => {
    mockDb.select.mockClear();
    mockInsertCustomer.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
    mockFindCustomersResult = [];
    mockLastCustomerCode = null;
    mockGeneratedCodes = [];
    generatedCodeIndex = 0;
  });

  it("successfully imports valid customers list and logs audit trail per customer", async () => {
    mockFindCustomersResult = [];
    mockGeneratedCodes = ["CUST0001", "CUST0002"];
    generatedCodeIndex = 0;

    const headers = ["Nama Pelanggan", "Inisial", "Kategori"];
    const data = [
      { "Nama Pelanggan": "PT Pionir Beton", Inisial: "PBI", Kategori: "Perusahaan" },
      { "Nama Pelanggan": "PT Bukit Mutiara", Inisial: "BMI", Kategori: "Perusahaan" },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    const result = await customersImportService({
      fileBuffer: buffer,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.imported).toBe(2);
    expect(mockInsertCustomer).toHaveBeenCalledTimes(2);
    expect(mockAuditLog).toHaveBeenCalledTimes(2);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("customers");
  });

  it("throws INVALID_IMPORT_DATA if sheet contains duplicate names", async () => {
    const headers = ["Nama Pelanggan", "Inisial", "Kategori"];
    const data = [
      { "Nama Pelanggan": "PT Pionir Beton", Inisial: "PBI", Kategori: "Perusahaan" },
      { "Nama Pelanggan": "PT Pionir Beton", Inisial: "PBI 2", Kategori: "Perusahaan" },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    await expect(
      customersImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });

  it("throws INVALID_IMPORT_DATA if customer name already exists in database", async () => {
    mockFindCustomersResult = [{ id: "cust-1", name: "PT Pionir Beton" } as unknown as CustomerRow];

    const headers = ["Nama Pelanggan", "Inisial", "Kategori"];
    const data = [{ "Nama Pelanggan": "PT Pionir Beton", Inisial: "PBI", Kategori: "Perusahaan" }];
    const buffer = await exportToExcel("Sheet1", headers, data);

    await expect(
      customersImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });

  it("treats names differing only by internal whitespace as duplicates", async () => {
    const headers = ["Nama Pelanggan", "Inisial", "Kategori"];
    const data = [
      { "Nama Pelanggan": "PT Pionir Beton", Inisial: "PBI", Kategori: "Perusahaan" },
      { "Nama Pelanggan": "PT Pionir   Beton", Inisial: "PBI 2", Kategori: "Perusahaan" },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    const promise = customersImportService({
      fileBuffer: buffer,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    await expect(promise).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });

  it("throws INVALID_IMPORT_DATA if schema validation fails (e.g. initial too long)", async () => {
    const headers = ["Nama Pelanggan", "Inisial", "Kategori"];
    const data = [
      {
        "Nama Pelanggan": "PT Pionir Beton",
        Inisial: "THIS_INITIAL_IS_WAY_TOO_LONG_AND_EXCEEDS_MAX_LENGTH_LIMIT",
        Kategori: "Perusahaan",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    await expect(
      customersImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });

  it("throws a merged INVALID_IMPORT_DATA for mixed validation and duplicate conflicts", async () => {
    mockFindCustomersResult = [{ id: "cust-1", name: "PT Pionir Beton" } as unknown as CustomerRow];

    const headers = ["Nama Pelanggan", "Inisial", "Kategori"];
    const data = [
      {
        "Nama Pelanggan": "Valid Name",
        Inisial: "THIS_INITIAL_IS_WAY_TOO_LONG_AND_EXCEEDS_MAX_LENGTH_LIMIT", // validation error
        Kategori: "Perusahaan",
      },
      {
        "Nama Pelanggan": "PT Pionir Beton", // duplicate db error
        Inisial: "PBI",
        Kategori: "Perusahaan",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    await expect(
      customersImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });
});
