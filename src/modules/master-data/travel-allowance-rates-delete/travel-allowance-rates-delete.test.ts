/* eslint-disable */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import { travelAllowanceRates } from "@/db/schema";

let mockRateRecord: any = null;

const mockDeleteRate = mock((id: string) =>
  Promise.resolve([
    {
      id,
      originLocationId: "origin-uuid",
      destinationLocationId: "dest-uuid",
      vehicleCategoryId: "cat-uuid",
      amount: "500000.00",
      currency: "IDR",
      isActive: false,
      createdAt: new Date("2026-01-05T08:00:00Z"),
      updatedAt: new Date("2026-01-05T08:30:00Z"),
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
      from: (table: unknown) => {
        return {
          innerJoin: () => ({
            innerJoin: () => ({
              innerJoin: () => ({
                where: () => ({
                  limit: () => {
                    return Promise.resolve(mockRateRecord ? [mockRateRecord] : []);
                  },
                }),
              }),
            }),
          }),
        };
      },
    };
  }),
  update: () => ({
    set: (patch: any) => ({
      where: () => ({
        returning: () => mockDeleteRate("rate-uuid"),
      }),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { travelAllowanceRatesDeleteService } =
  await import("./travel-allowance-rates-delete.service");

describe("travelAllowanceRatesDeleteService", () => {
  beforeEach(() => {
    mockRateRecord = {
      id: "rate-uuid",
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
    };
    mockDeleteRate.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  it("throws NotFoundError if rate does not exist or is already inactive", async () => {
    mockRateRecord = null;
    expect(
      travelAllowanceRatesDeleteService({
        id: "non-existent-uuid",
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("successfully soft deletes rate, logs audit, and invalidates cache", async () => {
    const result = await travelAllowanceRatesDeleteService({
      id: "rate-uuid",
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.success).toBe(true);
    expect(result.data.id).toBe("rate-uuid");
    expect(result.data.is_active).toBe(false);

    expect(mockDeleteRate.mock.calls).toHaveLength(1);
    expect(mockAuditLog.mock.calls).toHaveLength(1);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("travel-allowance-rates");
  });
});
