import { describe, it, expect, beforeEach, mock } from "bun:test";

let mockCategoryExists = false;
let mockCategoryRecord: Record<string, unknown> | null = null;
let mockSelectResult: (calls: number) => Promise<Record<string, unknown>[]>;

const mockUpdateCategory = mock((id: string, patch: { type?: string; name?: string }) =>
  Promise.resolve([
    {
      id,
      type: patch.type ?? "customer",
      name: patch.name ?? "Perusahaan",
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

let selectCalls = 0;
const mockDb = {
  transaction: (callback: (tx: unknown) => Promise<unknown>) => callback(mockDb),
  select: mock(() => {
    return {
      from: () => ({
        where: () => {
          return {
            limit: (_n: number) => {
              selectCalls++;
              return mockSelectResult(selectCalls);
            },
          };
        },
      }),
    };
  }),
  update: () => ({
    set: (patch: { type?: string; name?: string }) => ({
      where: () => ({
        returning: () => mockUpdateCategory("cat-uuid", patch),
      }),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { categoriesUpdateService } = await import("./categories-update.service");

describe("categoriesUpdateService", () => {
  beforeEach(() => {
    mockCategoryExists = false;
    mockCategoryRecord = {
      id: "cat-uuid",
      type: "customer",
      name: "Perusahaan",
      isActive: true,
      createdAt: new Date("2026-01-05T08:00:00Z"),
      updatedAt: new Date("2026-01-05T08:00:00Z"),
    };
    selectCalls = 0;
    mockSelectResult = (_calls) => {
      if (mockCategoryRecord && !mockCategoryExists) {
        return Promise.resolve([mockCategoryRecord]);
      }
      if (mockCategoryExists) {
        return Promise.resolve([{ id: "existing-other-id" }]);
      }
      return Promise.resolve([]);
    };
    mockUpdateCategory.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  const patchPayload = {
    name: "Perusahaan Baru",
  };

  it("throws NotFoundError if category does not exist", async () => {
    mockCategoryRecord = null;
    expect(
      categoriesUpdateService({
        id: "non-existent-uuid",
        payload: patchPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("throws ConflictError if updated name already exists for that type", async () => {
    mockSelectResult = (calls) => {
      if (calls === 1) return Promise.resolve(mockCategoryRecord ? [mockCategoryRecord] : []);
      return Promise.resolve([{ id: "existing-other-id" }]);
    };

    expect(
      categoriesUpdateService({
        id: "cat-uuid",
        payload: { name: "Duplicate Name" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrowError("Kategori sudah tersedia");
  });

  it("successfully updates category and logs audit", async () => {
    mockSelectResult = (calls) => {
      if (calls === 1) return Promise.resolve(mockCategoryRecord ? [mockCategoryRecord] : []);
      return Promise.resolve([]);
    };

    const result = await categoriesUpdateService({
      id: "cat-uuid",
      payload: patchPayload,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.id).toBe("cat-uuid");
    expect(result.name).toBe("PERUSAHAAN BARU");

    expect(mockUpdateCategory.mock.calls).toHaveLength(1);
    expect(mockAuditLog.mock.calls).toHaveLength(1);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("categories");
  });
});
