import { describe, it, expect, beforeEach, mock } from "bun:test";

let mockCategoryRecord: Record<string, unknown> | null = null;

const mockDeleteCategory = mock((id: string) =>
  Promise.resolve([
    {
      id,
      type: "customer",
      name: "Perusahaan_d_12345",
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
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve(mockCategoryRecord ? [mockCategoryRecord] : []),
        }),
      }),
    };
  }),
  update: () => ({
    set: (_patch: { name?: string; isActive?: boolean; updatedAt?: Date }) => ({
      where: () => ({
        returning: () => mockDeleteCategory("cat-uuid"),
      }),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { categoriesDeleteService } = await import("./categories-delete.service");

describe("categoriesDeleteService", () => {
  beforeEach(() => {
    mockCategoryRecord = {
      id: "cat-uuid",
      type: "customer",
      name: "Perusahaan",
      isActive: true,
      createdAt: new Date("2026-01-05T08:00:00Z"),
      updatedAt: new Date("2026-01-05T08:00:00Z"),
    };
    mockDeleteCategory.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  it("throws NotFoundError if category does not exist or is already inactive", async () => {
    mockCategoryRecord = null;
    expect(
      categoriesDeleteService({
        id: "non-existent-uuid",
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("successfully soft deletes category, logs audit, and invalidates cache", async () => {
    const result = await categoriesDeleteService({
      id: "cat-uuid",
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.success).toBe(true);
    expect(result.data.id).toBe("cat-uuid");
    expect(result.data.is_active).toBe(false);

    expect(mockDeleteCategory.mock.calls).toHaveLength(1);
    expect(mockAuditLog.mock.calls).toHaveLength(1);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("categories");
  });
});
