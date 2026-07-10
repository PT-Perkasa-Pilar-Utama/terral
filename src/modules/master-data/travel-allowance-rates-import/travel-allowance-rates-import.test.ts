import { describe, it, expect, beforeEach, mock } from "bun:test";
import { locations, categories } from "@/db/schema";

let mockLocResult: Array<{ id: string; name: string }> = [];
let mockCatResult: Array<{ id: string; name: string }> = [];
let mockExistingRate: unknown = null;

const mockInsertRate = mock(
  (_vals?: {
    originLocationId: string;
    destinationLocationId: string;
    vehicleCategoryId: string;
    amount: string;
    currency: string;
  }) =>
    Promise.resolve({
      id: "new-rate-uuid",
      amount: "500000.00",
      currency: "IDR",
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
        where: (_condition: unknown) => {
          let res: unknown[] = [];
          if (table === locations) {
            res = mockLocResult;
          } else if (table === categories) {
            res = mockCatResult;
          } else if (mockExistingRate) {
            res = [mockExistingRate];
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
    mockLocResult = [];
    mockCatResult = [];
    mockExistingRate = null;
  });

  it("successfully imports rates", async () => {
    mockLocResult = [{ id: "loc-1", name: "CIANJUR" }];
    mockCatResult = [{ id: "cat-1", name: "DTT BU" }];

    const headers = ["Nama Asal", "Nama Tujuan", "Kategori Kendaraan", "Nominal Uang Jalan"];
    const data = [
      {
        "Nama Asal": "Cianjur",
        "Nama Tujuan": "Ciawi",
        "Kategori Kendaraan": "DTT BU",
        "Nominal Uang Jalan": "500000",
      },
    ];
    // For mock response of second location select:
    mockDb.select = mock((_fields?: unknown) => {
      return {
        from: (table: unknown) => ({
          where: (_condition: unknown) => {
            let res: unknown[] = [];
            if (table === locations) {
              res = [{ id: "loc-1", name: "CIANJUR" }];
            } else if (table === categories) {
              res = [{ id: "cat-1", name: "DTT BU" }];
            }
            const p = Promise.resolve(res);
            return Object.assign(p, {
              limit: () => p,
            });
          },
        }),
      };
    });

    const buffer = await exportToExcel("Sheet1", headers, data);

    const result = await travelAllowanceRatesImportService({
      fileBuffer: buffer,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.imported).toBe(1);
    expect(mockInsertRate).toHaveBeenCalledTimes(1);
    expect(mockAuditLog).toHaveBeenCalledTimes(1);
    expect(mockInvalidateCacheNamespace).toHaveBeenCalledWith("mdcache:travel-allowance-rates:*");
  });
});
