import { describe, it, expect, beforeEach, mock } from "bun:test";

let mockCategoryExists = false;

const mockInsertCategory = mock((vals: { type: string; name: string }) =>
  Promise.resolve([
    {
      id: "new-category-uuid",
      type: vals.type,
      name: vals.name,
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
      from: () => ({
        where: () => ({
          limit: () => {
            return Promise.resolve(mockCategoryExists ? [{ id: "existing-uuid" }] : []);
          },
        }),
      }),
    };
  }),
  insert: () => ({
    values: (vals: { type: string; name: string }) => ({
      returning: () => mockInsertCategory(vals),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { categoriesCreateService } = await import("./categories-create.service");

describe("categoriesCreateService", () => {
  beforeEach(() => {
    mockCategoryExists = false;
    mockInsertCategory.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  const validPayload = {
    type: "customer" as const,
    name: "Perusahaan",
  };

  it("throws ConflictError if category name already exists for that type", async () => {
    mockCategoryExists = true;
    expect(
      categoriesCreateService({
        payload: validPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrowError("Kategori sudah tersedia");
  });

  it("successfully creates category and logs audit", async () => {
    const result = await categoriesCreateService({
      payload: validPayload,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.id).toBe("new-category-uuid");
    expect(result.type).toBe("customer");
    expect(result.name).toBe("PERUSAHAAN");

    expect(mockInsertCategory.mock.calls).toHaveLength(1);
    expect(mockAuditLog.mock.calls).toHaveLength(1);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("categories");
  });
});
