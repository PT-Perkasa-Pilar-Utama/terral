/* eslint-disable */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import { locations } from "@/db/schema";
import { hasColumnInChunks } from "@/test-utils/drizzle-condition";

let mockLocationExistsByCode = false;
let mockLocationExistsByName = false;
let mockLocationRecord: any = null;

const mockUpdateLocation = mock(
  (id: string, patch: { code?: string; name?: string; type?: string }) =>
    Promise.resolve([
      {
        id,
        code: patch.code ?? "CIAN",
        name: patch.name ?? "CIANJUR",
        type: patch.type ?? "bidirectional",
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
                // If checking by ID
                if (hasColumnInChunks(mockCapturedWhereCond, "id")) {
                  return Promise.resolve(mockLocationRecord ? [mockLocationRecord] : []);
                }
                if (hasColumnInChunks(mockCapturedWhereCond, "code")) {
                  return Promise.resolve(
                    mockLocationExistsByCode ? [{ id: "existing-other-id", code: "CIAN" }] : [],
                  );
                }
                if (hasColumnInChunks(mockCapturedWhereCond, "name")) {
                  return Promise.resolve(
                    mockLocationExistsByName ? [{ id: "existing-other-id", name: "CIANJUR" }] : [],
                  );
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
        returning: () => mockUpdateLocation("loc-uuid", patch),
      }),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { locationsUpdateService } = await import("./locations-update.service");

describe("locationsUpdateService", () => {
  beforeEach(() => {
    mockLocationExistsByCode = false;
    mockLocationExistsByName = false;
    mockLocationRecord = {
      id: "loc-uuid",
      code: "CIAN",
      name: "CIANJUR",
      type: "bidirectional",
      isActive: true,
      createdAt: new Date("2026-01-05T08:00:00Z"),
      updatedAt: new Date("2026-01-05T08:00:00Z"),
    };
    mockUpdateLocation.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  const updatePayload = {
    code: "cian2",
    name: "cianjur 2",
    type: "destination" as const,
  };

  it("throws NotFoundError if location does not exist", async () => {
    mockLocationRecord = null;
    expect(
      locationsUpdateService({
        id: "non-existent-uuid",
        payload: updatePayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("throws ConflictError if updated code already exists on another location", async () => {
    mockLocationExistsByCode = true;
    expect(
      locationsUpdateService({
        id: "loc-uuid",
        payload: updatePayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("throws ConflictError if updated name already exists on another location", async () => {
    mockLocationExistsByName = true;
    expect(
      locationsUpdateService({
        id: "loc-uuid",
        payload: updatePayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("successfully updates location fields, logs audit, and invalidates cache", async () => {
    const result = await locationsUpdateService({
      id: "loc-uuid",
      payload: updatePayload,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.id).toBe("loc-uuid");
    expect(result.code).toBe("CIAN2");
    expect(result.name).toBe("CIANJUR 2");
    expect(result.type).toBe("destination");

    expect(mockUpdateLocation.mock.calls).toHaveLength(1);
    expect(mockAuditLog.mock.calls).toHaveLength(1);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("locations");
  });
});
