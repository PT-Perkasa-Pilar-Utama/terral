/* eslint-disable */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import { vehicles } from "@/db/schema";

let mockVehicleRecord: any = null;

const mockDeleteVehicle = mock((id: string) =>
  Promise.resolve([
    {
      id,
      plateNumber: "B 9898 AKK_d_12345",
      vehicleType: "internal",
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
      from: (table: unknown) => ({
        innerJoin: () => ({
          leftJoin: () => ({
            where: () => ({
              limit: () => {
                return Promise.resolve(mockVehicleRecord ? [mockVehicleRecord] : []);
              },
            }),
          }),
        }),
        where: (cond: unknown) => ({
          limit: () => Promise.resolve(mockVehicleRecord ? [mockVehicleRecord] : []),
        }),
      }),
    };
  }),
  update: () => ({
    set: (patch: any) => ({
      where: () => ({
        returning: () => mockDeleteVehicle("veh-uuid"),
      }),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { vehiclesDeleteService } = await import("./vehicles-delete.service");

describe("vehiclesDeleteService", () => {
  beforeEach(() => {
    mockVehicleRecord = {
      id: "veh-uuid",
      plateNumber: "B 9898 AKK",
      vehicleType: "internal",
      category: "DTT BU",
      length: 640,
      width: 235,
      height: 170,
      volume: "25.568",
      supplierId: null,
      supplierName: null,
      capacity: "12 ton",
      isActive: true,
      createdAt: new Date("2026-01-05T08:00:00Z"),
      updatedAt: new Date("2026-01-05T08:00:00Z"),
    };
    mockDeleteVehicle.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  it("throws NotFoundError if vehicle does not exist or is already inactive", async () => {
    mockVehicleRecord = null;
    expect(
      vehiclesDeleteService({
        id: "non-existent-uuid",
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("successfully soft deletes vehicle, logs audit, and invalidates cache", async () => {
    const result = await vehiclesDeleteService({
      id: "veh-uuid",
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.success).toBe(true);
    expect(result.data.id).toBe("veh-uuid");
    expect(result.data.is_active).toBe(false);

    expect(mockDeleteVehicle.mock.calls).toHaveLength(1);
    expect(mockAuditLog.mock.calls).toHaveLength(1);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("vehicles");
  });
});
