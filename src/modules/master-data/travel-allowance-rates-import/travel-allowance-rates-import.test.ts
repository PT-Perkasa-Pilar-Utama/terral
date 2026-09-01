import { describe, it, expect, beforeEach, mock } from "bun:test";
import { locations, categories, travelAllowanceRates } from "@/db/schema";

let mockFindLocationResult: unknown = null;
let mockFindCategoryResult: unknown = null;
let mockFindRateResult: unknown = null;

const mockInsertRate = mock(
  (vals: {
    originLocationId: string;
    destinationLocationId: string;
    vehicleCategoryId: string;
    amount: string;
    currency: string;
  }) =>
    Promise.resolve({
      id: "new-rate-uuid",
      originLocationId: vals.originLocationId,
      destinationLocationId: vals.destinationLocationId,
      vehicleCategoryId: vals.vehicleCategoryId,
      amount: vals.amount,
      currency: vals.currency,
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
          if (table === locations) {
            res = mockFindLocationResult ? [mockFindLocationResult] : [];
          } else if (table === categories) {
            res = mockFindCategoryResult ? [mockFindCategoryResult] : [];
          } else if (table === travelAllowanceRates) {
            res = mockFindRateResult ? [mockFindRateResult] : [];
          }
          const p = Promise.resolve(res);
          const mockQuery = Object.assign(p, {
            limit: () => mockQuery,
          });
          return mockQuery;
        },
      }),
    };
  }),
  insert: () => ({
    values: (vals: {
      originLocationId: string;
      destinationLocationId: string;
      vehicleCategoryId: string;
      amount: string;
      currency: string;
    }) => ({
      returning: () => Promise.resolve([mockInsertRate(vals)]),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { travelAllowanceRatesImportService } =
  await import("./travel-allowance-rates-import.service");
const { exportToExcel } = await import("../bulk/bulk.utils");

describe("travelAllowanceRatesImportService", () => {
  beforeEach(() => {
    mockDb.select.mockClear();
    mockInsertRate.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
    mockFindLocationResult = null;
    mockFindCategoryResult = null;
    mockFindRateResult = null;
  });

  it("successfully imports travel allowance rates", async () => {
    mockFindLocationResult = { id: "loc-1", name: "Cianjur", isActive: true };
    mockFindCategoryResult = { id: "cat-1", name: "Tronton", type: "vehicle", isActive: true };

    const headers = ["Nama Asal", "Nama Tujuan", "Kategori Kendaraan", "Nominal Uang Jalan"];
    const data = [
      {
        "Nama Asal": "Cianjur",
        "Nama Tujuan": "Ciawi",
        "Kategori Kendaraan": "Tronton",
        "Nominal Uang Jalan": "150000",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);

    const result = await travelAllowanceRatesImportService({
      fileBuffer: buffer,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });
    expect(result.imported).toBe(1);
    expect(mockInsertRate).toHaveBeenCalledTimes(1);
    expect(mockAuditLog).toHaveBeenCalledTimes(1);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("travel-allowance-rates");
  });

  it("throws BadRequestError on empty file", async () => {
    const buffer = await exportToExcel("Sheet1", [], []);
    await expect(
      travelAllowanceRatesImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_FILE_FORMAT");
  });

  it("throws InvalidImportDataError when origin equals destination", async () => {
    const headers = ["Nama Asal", "Nama Tujuan", "Kategori Kendaraan", "Nominal Uang Jalan"];
    const data = [
      {
        "Nama Asal": "Ciawi",
        "Nama Tujuan": "Ciawi",
        "Kategori Kendaraan": "Tronton",
        "Nominal Uang Jalan": "150000",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);
    await expect(
      travelAllowanceRatesImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });

  it("throws InvalidImportDataError when locations are not found", async () => {
    mockFindLocationResult = null; // locations not found
    const headers = ["Nama Asal", "Nama Tujuan", "Kategori Kendaraan", "Nominal Uang Jalan"];
    const data = [
      {
        "Nama Asal": "Cianjur",
        "Nama Tujuan": "Ciawi",
        "Kategori Kendaraan": "Tronton",
        "Nominal Uang Jalan": "150000",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);
    await expect(
      travelAllowanceRatesImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });

  it("throws InvalidImportDataError on DB duplicate active triple key", async () => {
    mockFindLocationResult = { id: "loc-1", name: "Cianjur", isActive: true };
    mockFindCategoryResult = { id: "cat-1", name: "Tronton", type: "vehicle", isActive: true };
    mockFindRateResult = {
      id: "rate-1",
      originLocationId: "loc-1",
      destinationLocationId: "loc-1",
      vehicleCategoryId: "cat-1",
    };

    const headers = ["Nama Asal", "Nama Tujuan", "Kategori Kendaraan", "Nominal Uang Jalan"];
    const data = [
      {
        "Nama Asal": "Cianjur",
        "Nama Tujuan": "Ciawi",
        "Kategori Kendaraan": "Tronton",
        "Nominal Uang Jalan": "150000",
      },
    ];
    const buffer = await exportToExcel("Sheet1", headers, data);
    await expect(
      travelAllowanceRatesImportService({
        fileBuffer: buffer,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toHaveProperty("code", "INVALID_IMPORT_DATA");
  });
});
