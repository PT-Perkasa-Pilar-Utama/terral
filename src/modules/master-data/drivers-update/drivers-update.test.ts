/* eslint-disable */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import { drivers } from "@/db/schema";

let mockDriverExistsByCode = false;
let mockDriverExistsByName = false;
let mockDriverRecord: any = null;

const mockUpdateDriver = mock((id: string, patch: any) =>
  Promise.resolve([
    {
      id,
      code: patch.code ?? "9001",
      name: patch.name ?? "YUSUF",
      idCardNumber: patch.idCardNumber !== undefined ? patch.idCardNumber : "3201011234567890",
      driverLicenseNumber:
        patch.driverLicenseNumber !== undefined ? patch.driverLicenseNumber : "B-0011223344",
      phone: patch.phone !== undefined ? patch.phone : "0812-0000-0000",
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
        where: (cond: unknown) => {
          return {
            limit: (_n: number) => {
              if (table === drivers) {
                // If checking current driver
                if (mockDriverRecord && !mockDriverExistsByCode && !mockDriverExistsByName) {
                  return Promise.resolve([mockDriverRecord]);
                }
                if (mockDriverExistsByCode) {
                  return Promise.resolve([{ id: "existing-other-id", code: "9002" }]);
                }
                if (mockDriverExistsByName) {
                  return Promise.resolve([{ id: "existing-other-id", name: "YUSUF" }]);
                }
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
        returning: () => mockUpdateDriver("drv-uuid", patch),
      }),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { driversUpdateService } = await import("./drivers-update.service");

describe("driversUpdateService", () => {
  beforeEach(() => {
    mockDriverExistsByCode = false;
    mockDriverExistsByName = false;
    mockDriverRecord = {
      id: "drv-uuid",
      code: "9001",
      name: "YUSUF",
      idCardNumber: "3201011234567890",
      driverLicenseNumber: "B-0011223344",
      phone: "0812-0000-0000",
      isActive: true,
      createdAt: new Date("2026-01-05T08:00:00Z"),
      updatedAt: new Date("2026-01-05T08:00:00Z"),
    };
    mockUpdateDriver.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  const patchPayload = {
    phone: "0812-1111-2222",
  };

  it("throws NotFoundError if driver does not exist", async () => {
    mockDriverRecord = null;
    expect(
      driversUpdateService({
        id: "non-existent-uuid",
        payload: patchPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("successfully updates driver phone and logs audit", async () => {
    const result = await driversUpdateService({
      id: "drv-uuid",
      payload: patchPayload,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.id).toBe("drv-uuid");
    expect(result.phone).toBe("0812-1111-2222");

    expect(mockUpdateDriver.mock.calls).toHaveLength(1);
    expect(mockAuditLog.mock.calls).toHaveLength(1);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("drivers");
  });
});
