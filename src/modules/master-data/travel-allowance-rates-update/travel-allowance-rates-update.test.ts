import { describe, it, expect, beforeEach, mock } from "bun:test";
import { travelAllowanceRates, locations, categories } from "@/db/schema";

let mockRateExists = false;
let mockRateRecord: Record<string, unknown> | null = null;

const mockUpdateRate = mock(
  (
    id: string,
    patch: {
      originLocationId?: string;
      destinationLocationId?: string;
      vehicleCategoryId?: string;
      amount?: string;
      currency?: string;
    },
  ) =>
    Promise.resolve([
      {
        id,
        originLocationId: patch.originLocationId ?? "origin-uuid",
        destinationLocationId: patch.destinationLocationId ?? "dest-uuid",
        vehicleCategoryId: patch.vehicleCategoryId ?? "cat-uuid",
        amount: patch.amount ? Number(patch.amount).toFixed(2) : "500000.00",
        currency: patch.currency ?? "IDR",
        isActive: true,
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
          where: () => {
            return {
              limit: (_n: number) => {
                if (table === locations) {
                  return Promise.resolve([{ id: "loc-uuid", code: "CIAN", name: "Cianjur" }]);
                }
                if (table === categories) {
                  return Promise.resolve([{ id: "cat-uuid", type: "vehicle", name: "DTT BU" }]);
                }
                if (table === travelAllowanceRates) {
                  return Promise.resolve(
                    mockRateExists ? [{ id: "existing-other-rate-uuid" }] : [],
                  );
                }
                return Promise.resolve([]);
              },
            };
          },
        };
      },
    };
  }),
  update: () => ({
    set: (patch: {
      originLocationId?: string;
      destinationLocationId?: string;
      vehicleCategoryId?: string;
      amount?: string;
      currency?: string;
    }) => ({
      where: () => ({
        returning: () => mockUpdateRate("rate-uuid", patch),
      }),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { travelAllowanceRatesUpdateService } =
  await import("./travel-allowance-rates-update.service");

describe("travelAllowanceRatesUpdateService", () => {
  beforeEach(() => {
    mockRateExists = false;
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
    mockUpdateRate.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  const patchPayload = {
    amount: 550000,
  };

  it("throws NotFoundError if rate does not exist", async () => {
    mockRateRecord = null;
    expect(
      travelAllowanceRatesUpdateService({
        id: "non-existent-uuid",
        payload: patchPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("throws ValidationError if origin and destination locations are updated to be identical", async () => {
    expect(
      travelAllowanceRatesUpdateService({
        id: "rate-uuid",
        payload: {
          origin_location_id: "loc-uuid",
          destination_location_id: "loc-uuid",
        },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("successfully updates rate amount and logs audit", async () => {
    const result = await travelAllowanceRatesUpdateService({
      id: "rate-uuid",
      payload: patchPayload,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.id).toBe("rate-uuid");
    expect(result.amount).toBe("550000.00");

    expect(mockUpdateRate.mock.calls).toHaveLength(1);
    expect(mockAuditLog.mock.calls).toHaveLength(1);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("travel-allowance-rates");
  });
});
