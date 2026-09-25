/* eslint-disable */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import { vehicles, categories, suppliers } from "@/db/schema";

let mockVehicleExistsByPlate = false;
let mockCategoryExists = true;
let mockSupplierExists = true;

const mockInsertVehicle = mock((vals: any) =>
  Promise.resolve([
    {
      id: "new-vehicle-uuid",
      plateNumber: vals.plateNumber,
      vehicleType: vals.vehicleType,
      vehicleCategoryId: vals.vehicleCategoryId,
      length: vals.length,
      width: vals.width,
      height: vals.height,
      volume: vals.volume,
      supplierId: vals.supplierId,
      capacity: vals.capacity,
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

const mockDb = {
  transaction: (callback: (tx: unknown) => Promise<unknown>) => callback(mockDb),
  select: mock(() => {
    return {
      from: (table: unknown) => ({
        innerJoin: () => ({
          leftJoin: () => ({
            where: () => ({
              limit: () =>
                Promise.resolve([
                  {
                    id: "new-vehicle-uuid",
                    plateNumber: "B 9898 AKK",
                    vehicleType: "internal",
                    vehicleCategoryId: "cat-uuid",
                    isActive: true,
                    createdAt: new Date("2026-01-05T08:00:00Z"),
                    updatedAt: new Date("2026-01-05T08:00:00Z"),
                    category: "DTT BU",
                    supplierName: null,
                  },
                ]),
            }),
          }),
        }),
        where: () => ({
          limit: () => {
            if (table === categories) {
              return Promise.resolve(
                mockCategoryExists ? [{ id: "cat-uuid", name: "DTT BU" }] : [],
              );
            }
            if (table === suppliers) {
              return Promise.resolve(
                mockSupplierExists ? [{ id: "supp-uuid", name: "PT Tarabatuh" }] : [],
              );
            }
            if (table === vehicles) {
              return Promise.resolve(mockVehicleExistsByPlate ? [{ id: "existing-id" }] : []);
            }
            return Promise.resolve([]);
          },
        }),
      }),
    };
  }),
  insert: () => ({
    values: (vals: any) => ({
      returning: () => mockInsertVehicle(vals),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { vehiclesCreateService } = await import("./vehicles-create.service");

describe("vehiclesCreateService", () => {
  beforeEach(() => {
    mockVehicleExistsByPlate = false;
    mockCategoryExists = true;
    mockSupplierExists = true;
    mockInsertVehicle.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  const validPayload = {
    plate_number: "b 9898 akk",
    vehicle_type: "internal" as const,
    vehicle_category: "DTT BU",
    capacity: "12 ton",
  };

  it("throws ConflictError if vehicle plate already exists", async () => {
    mockVehicleExistsByPlate = true;
    expect(
      vehiclesCreateService({
        payload: validPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("throws UnprocessableEntityError if external vehicle type has no supplier_id", async () => {
    expect(
      vehiclesCreateService({
        payload: {
          ...validPayload,
          vehicle_type: "external" as const,
        },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("successfully creates vehicle and logs audit", async () => {
    const result = await vehiclesCreateService({
      payload: {
        ...validPayload,
        length_cm: 640,
        width_cm: 235,
        height_cm: 170,
        volume_m3: 25.568,
      },
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.plate_number).toBe("B 9898 AKK");
    expect(result.volume_m3).toBe(25.568);
    expect(mockInsertVehicle.mock.calls).toHaveLength(1);
    expect(mockAuditLog.mock.calls).toHaveLength(1);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("vehicles");
  });
});
