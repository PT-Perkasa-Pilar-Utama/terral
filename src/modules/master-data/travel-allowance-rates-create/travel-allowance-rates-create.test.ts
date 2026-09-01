/* eslint-disable */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import { travelAllowanceRates, locations, categories } from "@/db/schema";
import { hasColumnInChunks } from "@/test-utils/drizzle-condition";

let mockRateExists = false;
let mockLocationExists = true;
let mockCategoryExists = true;

const mockInsertRate = mock(
  (vals: {
    originLocationId: string;
    destinationLocationId: string;
    vehicleCategoryId: string;
    amount: string;
  }) =>
    Promise.resolve([
      {
        id: "new-rate-uuid",
        originLocationId: vals.originLocationId,
        destinationLocationId: vals.destinationLocationId,
        vehicleCategoryId: vals.vehicleCategoryId,
        amount: Number(vals.amount).toFixed(2),
        currency: "IDR",
        isActive: true,
        createdAt: new Date("2026-01-05T08:00:00Z"),
        updatedAt: new Date("2026-01-05T08:00:00Z"),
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

let mockCapturedWhereCond: unknown = null;

const mockDb = {
  transaction: (callback: (tx: unknown) => Promise<unknown>) => callback(mockDb),
  select: mock(() => {
    return {
      from: (table: unknown) => ({
        innerJoin: () => ({
          innerJoin: () => ({
            innerJoin: () => ({
              where: () => ({
                limit: () =>
                  Promise.resolve([
                    {
                      id: "new-rate-uuid",
                      originLocationId: "origin-uuid",
                      destinationLocationId: "dest-uuid",
                      vehicleCategoryId: "cat-uuid",
                      amount: "500000.00",
                      currency: "IDR",
                      isActive: true,
                      createdAt: new Date("2026-01-05T08:00:00Z"),
                      updatedAt: new Date("2026-01-05T08:00:00Z"),
                      origin_location: { id: "origin-uuid", code: "CIAN", name: "Cianjur" },
                      destination_location: { id: "dest-uuid", code: "CIAW", name: "Ciawi" },
                      vehicle_category: "DTT BU",
                    },
                  ]),
              }),
            }),
          }),
        }),
        where: (cond: unknown) => {
          mockCapturedWhereCond = cond;
          return {
            limit: (_n: number) => {
              if (table === locations) {
                return Promise.resolve(
                  mockLocationExists ? [{ id: "loc-uuid", code: "CIAN", name: "Cianjur" }] : [],
                );
              }
              if (table === categories) {
                return Promise.resolve(
                  mockCategoryExists ? [{ id: "cat-uuid", type: "vehicle", name: "DTT BU" }] : [],
                );
              }
              if (table === travelAllowanceRates) {
                return Promise.resolve(mockRateExists ? [{ id: "existing-rate-uuid" }] : []);
              }
              return Promise.resolve([]);
            },
          };
        },
      }),
    };
  }),
  insert: () => ({
    values: (vals: any) => ({
      returning: () => mockInsertRate(vals),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { travelAllowanceRatesCreateService } =
  await import("./travel-allowance-rates-create.service");

describe("travelAllowanceRatesCreateService", () => {
  beforeEach(() => {
    mockRateExists = false;
    mockLocationExists = true;
    mockCategoryExists = true;
    mockInsertRate.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  const validPayload = {
    origin_location_id: "origin-uuid",
    destination_location_id: "dest-uuid",
    vehicle_category: "DTT BU",
    amount: 500000,
    currency: "IDR",
  };

  it("throws ValidationError if origin location does not exist", async () => {
    mockLocationExists = false;
    expect(
      travelAllowanceRatesCreateService({
        payload: validPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("throws ValidationError if origin and destination locations are identical", async () => {
    expect(
      travelAllowanceRatesCreateService({
        payload: {
          ...validPayload,
          destination_location_id: "origin-uuid",
        },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("throws ConflictError if active rate for combination already exists", async () => {
    // Make first select for location pass, then rate fail
    let callCount = 0;
    (mockDb.select as any).mockImplementation(
      () =>
        ({
          from: (table: any) => ({
            where: () => ({
              limit: () => {
                callCount++;
                if (callCount <= 2) {
                  return Promise.resolve([{ id: "loc-uuid", code: "CIAN", name: "Cianjur" }]);
                }
                if (table === categories) {
                  return Promise.resolve([{ id: "cat-uuid", type: "vehicle", name: "DTT BU" }]);
                }
                // Rates check
                return Promise.resolve([{ id: "existing-rate-uuid" }]);
              },
            }),
          }),
        }) as any,
    );

    expect(
      travelAllowanceRatesCreateService({
        payload: validPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("successfully creates allowance rate and logs audit", async () => {
    let callCount = 0;
    mockDb.select.mockImplementation(() => ({
      from: (table: any) => {
        // Special case for the inner join nested call at the end of create service
        const isJoined = typeof table.innerJoin === "function";
        return {
          innerJoin: () => ({
            innerJoin: () => ({
              innerJoin: () => ({
                where: () => ({
                  limit: () =>
                    Promise.resolve([
                      {
                        id: "new-rate-uuid",
                        originLocationId: "origin-uuid",
                        destinationLocationId: "dest-uuid",
                        vehicleCategoryId: "cat-uuid",
                        amount: "500000.00",
                        currency: "IDR",
                        isActive: true,
                        createdAt: new Date("2026-01-05T08:00:00Z"),
                        updatedAt: new Date("2026-01-05T08:00:00Z"),
                        origin_location: { id: "origin-uuid", code: "CIAN", name: "Cianjur" },
                        destination_location: { id: "dest-uuid", code: "CIAW", name: "Ciawi" },
                        vehicle_category: "DTT BU",
                      },
                    ]),
                }),
              }),
            }),
          }),
          where: () => ({
            limit: () => {
              callCount++;
              if (callCount <= 2) {
                return Promise.resolve([{ id: "loc-uuid", code: "CIAN", name: "Cianjur" }]);
              }
              if (table === categories) {
                return Promise.resolve([{ id: "cat-uuid", type: "vehicle", name: "DTT BU" }]);
              }
              // Rates check
              return Promise.resolve([]);
            },
          }),
        };
      },
    }));

    const result = await travelAllowanceRatesCreateService({
      payload: validPayload,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.id).toBe("new-rate-uuid");
    expect(result.amount).toBe("500000.00");
    expect(result.vehicle_category).toBe("DTT BU");

    expect(mockInsertRate.mock.calls).toHaveLength(1);
    expect(mockAuditLog.mock.calls).toHaveLength(1);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("travel-allowance-rates");
  });
});
