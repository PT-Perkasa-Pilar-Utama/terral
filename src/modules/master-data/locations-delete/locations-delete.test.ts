/* eslint-disable */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import { locations } from "@/db/schema";
import { hasColumnInChunks } from "@/test-utils/drizzle-condition";

let mockLocationRecord: any = null;

const mockDeleteLocation = mock((id: string) =>
  Promise.resolve([
    {
      id,
      code: "CIAN_d_12345",
      name: "CIANJUR_d_12345",
      type: "bidirectional",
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

let mockCapturedWhereCond: unknown = null;

const mockDb = {
  transaction: (callback: (tx: unknown) => Promise<unknown>) => callback(mockDb),
  select: mock(() => {
    return {
      from: (table: unknown) => ({
        where: (cond: unknown) => {
          mockCapturedWhereCond = cond;
          return {
            limit: (_n: number) => {
              if (table === locations) {
                if (hasColumnInChunks(mockCapturedWhereCond, "id")) {
                  return Promise.resolve(mockLocationRecord ? [mockLocationRecord] : []);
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
        returning: () => mockDeleteLocation("loc-uuid"),
      }),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { locationsDeleteService } = await import("./locations-delete.service");

describe("locationsDeleteService", () => {
  beforeEach(() => {
    mockLocationRecord = {
      id: "loc-uuid",
      code: "CIAN",
      name: "CIANJUR",
      type: "bidirectional",
      isActive: true,
      createdAt: new Date("2026-01-05T08:00:00Z"),
      updatedAt: new Date("2026-01-05T08:00:00Z"),
    };
    mockDeleteLocation.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  it("throws NotFoundError if location does not exist or is already inactive", async () => {
    mockLocationRecord = null;
    expect(
      locationsDeleteService({
        id: "non-existent-uuid",
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("successfully soft deletes location, logs audit, and invalidates cache", async () => {
    const result = await locationsDeleteService({
      id: "loc-uuid",
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.success).toBe(true);
    expect(result.data.id).toBe("loc-uuid");
    expect(result.data.is_active).toBe(false);

    expect(mockDeleteLocation.mock.calls).toHaveLength(1);
    expect(mockAuditLog.mock.calls).toHaveLength(1);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("locations");
  });
});
