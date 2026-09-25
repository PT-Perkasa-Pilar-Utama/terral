/* eslint-disable */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import { vehicles, categories, suppliers } from "@/db/schema";

let mockVehicleExistsByPlate = false;
let mockVehicleRecord: any = null;

const mockUpdateVehicle = mock((id: string, patch: any) =>
  Promise.resolve([
    {
      id,
      plateNumber: patch.plateNumber ?? "B 9898 AKK",
      vehicleType: patch.vehicleType ?? "internal",
      vehicleCategoryId: patch.vehicleCategoryId ?? "cat-uuid",
      length: patch.length !== undefined ? patch.length : 640,
      width: patch.width !== undefined ? patch.width : 235,
      height: patch.height !== undefined ? patch.height : 170,
      volume: patch.volume !== undefined ? patch.volume : "25.568",
      supplierId: patch.supplierId !== undefined ? patch.supplierId : null,
      capacity: patch.capacity !== undefined ? patch.capacity : "12 ton",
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
        where: (cond: unknown) => {
          return {
            limit: (_n: number) => {
              if (table === categories) {
                return Promise.resolve([{ id: "cat-uuid", name: "DTT BU" }]);
              }
              if (table === suppliers) {
                return Promise.resolve([{ id: "supp-uuid", name: "PT Tarabatuh" }]);
              }
              if (table === vehicles) {
                return Promise.resolve(
                  mockVehicleExistsByPlate ? [{ id: "existing-other-id" }] : [],
                );
              }
              return Promise.resolve([]);
            },
          };
        },
      }),
    };
  }),
  update: () => ({
    set: (patch: any) => ({
      where: () => ({
        returning: () => mockUpdateVehicle("veh-uuid", patch),
      }),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { vehiclesUpdateService } = await import("./vehicles-update.service");

describe("vehiclesUpdateService", () => {
  beforeEach(() => {
    mockVehicleExistsByPlate = false;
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
    mockUpdateVehicle.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  const patchPayload = {
    capacity: "14 ton",
  };

  it("throws NotFoundError if vehicle does not exist", async () => {
    mockVehicleRecord = null;
    expect(
      vehiclesUpdateService({
        id: "non-existent-uuid",
        payload: patchPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("successfully updates vehicle capacity and logs audit", async () => {
    const result = await vehiclesUpdateService({
      id: "veh-uuid",
      payload: patchPayload,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.id).toBe("veh-uuid");
    expect(result.capacity).toBe("14 ton");

    expect(mockUpdateVehicle.mock.calls).toHaveLength(1);
    expect(mockAuditLog.mock.calls).toHaveLength(1);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("vehicles");
  });
});
