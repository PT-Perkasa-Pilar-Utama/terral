import { describe, it, expect, beforeEach, mock } from "bun:test";
import { locations } from "@/db/schema";
import { hasColumnInChunks } from "@/test-utils/drizzle-condition";

let mockLocationExistsByCode = false;
let mockLocationExistsByName = false;

const mockInsertLocation = mock((vals: { code: string; name: string; type: string }) =>
  Promise.resolve([
    {
      id: "new-location-uuid",
      code: vals.code,
      name: vals.name,
      type: vals.type,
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
        where: (cond: unknown) => {
          mockCapturedWhereCond = cond;
          return {
            limit: (_n: number) => {
              if (table === locations) {
                if (hasColumnInChunks(mockCapturedWhereCond, "code")) {
                  return Promise.resolve(mockLocationExistsByCode ? [{ id: "existing-id" }] : []);
                }
                if (hasColumnInChunks(mockCapturedWhereCond, "name")) {
                  return Promise.resolve(mockLocationExistsByName ? [{ id: "existing-id" }] : []);
                }
              }
              return Promise.resolve([]);
            },
          };
        },
      }),
    };
  }),
  insert: () => ({
    values: (vals: { code: string; name: string; type: string }) => ({
      returning: () => mockInsertLocation(vals),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { locationsCreateService } = await import("./locations-create.service");

describe("locationsCreateService", () => {
  beforeEach(() => {
    mockLocationExistsByCode = false;
    mockLocationExistsByName = false;
    mockInsertLocation.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  const validPayload = {
    code: "cian",
    name: "cianjur",
    type: "bidirectional" as const,
  };

  it("throws ConflictError if location code already exists", async () => {
    mockLocationExistsByCode = true;
    expect(
      locationsCreateService({
        payload: validPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("throws ConflictError if location name already exists", async () => {
    mockLocationExistsByName = true;
    expect(
      locationsCreateService({
        payload: validPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("successfully inserts location with uppercase values, audit log and cache invalidation", async () => {
    const result = await locationsCreateService({
      payload: validPayload,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.id).toBe("new-location-uuid");
    expect(result.code).toBe("CIAN");
    expect(result.name).toBe("CIANJUR");
    expect(result.type).toBe("bidirectional");
    expect(result.is_active).toBe(true);

    expect(mockInsertLocation.mock.calls).toHaveLength(1);
    expect(mockAuditLog.mock.calls).toHaveLength(1);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("locations");
  });
});
