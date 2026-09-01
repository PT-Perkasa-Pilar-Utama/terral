/* eslint-disable */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import { drivers } from "@/db/schema";

let mockDriverExistsByCode = false;
let mockDriverExistsByName = false;

const mockInsertDriver = mock((vals: any) =>
  Promise.resolve([
    {
      id: "new-driver-uuid",
      code: vals.code,
      name: vals.name,
      idCardNumber: vals.idCardNumber,
      driverLicenseNumber: vals.driverLicenseNumber,
      phone: vals.phone,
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
        where: (cond: unknown) => ({
          limit: (_n: number) => {
            if (mockDriverExistsByCode) {
              return Promise.resolve([{ id: "existing-driver-id", code: "9001" }]);
            }
            if (mockDriverExistsByName) {
              return Promise.resolve([{ id: "existing-driver-id", name: "YUSUF" }]);
            }
            return Promise.resolve([]);
          },
        }),
      }),
    };
  }),
  insert: () => ({
    values: (vals: any) => ({
      returning: () => mockInsertDriver(vals),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { driversCreateService } = await import("./drivers-create.service");

describe("driversCreateService", () => {
  beforeEach(() => {
    mockDriverExistsByCode = false;
    mockDriverExistsByName = false;
    mockInsertDriver.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  const validPayload = {
    code: "9001",
    name: "yusuf",
    id_card_number: "3201011234567890",
    driver_license_number: "B-0011223344",
    phone: "0812-0000-0000",
  };

  it("throws ConflictError if driver code already exists", async () => {
    mockDriverExistsByCode = true;
    expect(
      driversCreateService({
        payload: validPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("throws ConflictError if driver name already exists", async () => {
    mockDriverExistsByName = true;
    expect(
      driversCreateService({
        payload: validPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("successfully creates driver, upper-cases name, and logs audit", async () => {
    const result = await driversCreateService({
      payload: validPayload,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.code).toBe("9001");
    expect(result.name).toBe("YUSUF");
    expect(mockInsertDriver.mock.calls).toHaveLength(1);
    expect(mockAuditLog.mock.calls).toHaveLength(1);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("drivers");
  });
});
