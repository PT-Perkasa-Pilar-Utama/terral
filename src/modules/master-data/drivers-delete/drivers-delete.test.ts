/* eslint-disable */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import { drivers } from "@/db/schema";

let mockDriverRecord: any = null;

const mockDeleteDriver = mock((id: string) =>
  Promise.resolve([
    {
      id,
      code: "9001_d_12345",
      name: "YUSUF_d_12345",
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
        where: (cond: unknown) => ({
          limit: () => {
            return Promise.resolve(mockDriverRecord ? [mockDriverRecord] : []);
          },
        }),
      }),
    };
  }),
  update: () => ({
    set: (patch: any) => ({
      where: () => ({
        returning: () => mockDeleteDriver("drv-uuid"),
      }),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { driversDeleteService } = await import("./drivers-delete.service");

describe("driversDeleteService", () => {
  beforeEach(() => {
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
    mockDeleteDriver.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  it("throws NotFoundError if driver does not exist or is already inactive", async () => {
    mockDriverRecord = null;
    expect(
      driversDeleteService({
        id: "non-existent-uuid",
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("successfully soft deletes driver, logs audit, and invalidates cache", async () => {
    const result = await driversDeleteService({
      id: "drv-uuid",
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.success).toBe(true);
    expect(result.data.id).toBe("drv-uuid");
    expect(result.data.is_active).toBe(false);

    expect(mockDeleteDriver.mock.calls).toHaveLength(1);
    expect(mockAuditLog.mock.calls).toHaveLength(1);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("drivers");
  });
});
