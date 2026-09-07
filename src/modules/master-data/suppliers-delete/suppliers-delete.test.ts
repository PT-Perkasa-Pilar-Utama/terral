import { describe, it, expect, beforeEach, mock } from "bun:test";

let mockSupplierRecord: Record<string, unknown> | null = null;

const mockDeleteSupplier = mock((id: string) =>
  Promise.resolve([
    {
      id,
      code: "SUPP0001_d_12345",
      name: "PT TARABATUH MANUNGGAL",
      inisial: "TTM",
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
        innerJoin: () => ({
          where: () => ({
            limit: () => {
              return Promise.resolve(mockSupplierRecord ? [mockSupplierRecord] : []);
            },
          }),
        }),
        where: () => ({
          limit: () => Promise.resolve(mockSupplierRecord ? [mockSupplierRecord] : []),
        }),
      }),
    };
  }),
  update: () => ({
    set: (_patch: { code?: string; isActive?: boolean; updatedAt?: Date }) => ({
      where: () => ({
        returning: () => mockDeleteSupplier("supp-uuid"),
      }),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { suppliersDeleteService } = await import("./suppliers-delete.service");

describe("suppliersDeleteService", () => {
  beforeEach(() => {
    mockSupplierRecord = {
      id: "supp-uuid",
      code: "SUPP0001",
      name: "PT TARABATUH MANUNGGAL",
      inisial: "TTM",
      category: "Perusahaan",
      isActive: true,
      createdAt: new Date("2026-01-05T08:00:00Z"),
      updatedAt: new Date("2026-01-05T08:00:00Z"),
    };
    mockDeleteSupplier.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  it("throws NotFoundError if supplier does not exist or is already inactive", async () => {
    mockSupplierRecord = null;
    expect(
      suppliersDeleteService({
        id: "non-existent-uuid",
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("successfully soft deletes supplier, logs audit, and invalidates cache", async () => {
    const result = await suppliersDeleteService({
      id: "supp-uuid",
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.success).toBe(true);
    expect(result.data.id).toBe("supp-uuid");
    expect(result.data.is_active).toBe(false);

    expect(mockDeleteSupplier.mock.calls).toHaveLength(1);
    expect(mockAuditLog.mock.calls).toHaveLength(1);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("suppliers");
  });
});
