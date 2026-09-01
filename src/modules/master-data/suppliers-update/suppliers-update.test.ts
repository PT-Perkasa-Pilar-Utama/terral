import { describe, it, expect, beforeEach, mock } from "bun:test";
import { suppliers, categories } from "@/db/schema";

let mockSupplierExistsByName = false;
let mockSupplierExistsByInisial = false;
let mockCategoryExists = true;
let mockSupplierRecord: Record<string, unknown> | null = null;

const mockUpdateSupplier = mock(
  (id: string, patch: { name?: string; inisial?: string; categoryId?: string }) =>
    Promise.resolve([
      {
        id,
        code: "SUPP0001",
        name: patch.name ?? "PT TARABATUH MANUNGGAL",
        inisial: patch.inisial ?? "TTM",
        categoryId: patch.categoryId ?? "cat-uuid",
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
        innerJoin: () => ({
          where: () => ({
            limit: () => {
              return Promise.resolve(mockSupplierRecord ? [mockSupplierRecord] : []);
            },
          }),
        }),
        where: () => {
          return {
            limit: (_n: number) => {
              if (table === categories) {
                return Promise.resolve(
                  mockCategoryExists
                    ? [{ id: "cat-uuid", type: "supplier", name: "Perusahaan", isActive: true }]
                    : [],
                );
              }
              if (table === suppliers) {
                if (mockSupplierExistsByName || mockSupplierExistsByInisial) {
                  return Promise.resolve([{ id: "existing-other-id" }]);
                }
                return Promise.resolve([]);
              }
              return Promise.resolve([]);
            },
          };
        },
      }),
    };
  }),
  update: () => ({
    set: (patch: { name?: string; inisial?: string; categoryId?: string }) => ({
      where: () => ({
        returning: () => mockUpdateSupplier("supp-uuid", patch),
      }),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { suppliersUpdateService } = await import("./suppliers-update.service");

describe("suppliersUpdateService", () => {
  beforeEach(() => {
    mockSupplierExistsByName = false;
    mockSupplierExistsByInisial = false;
    mockCategoryExists = true;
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
    mockUpdateSupplier.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  const patchPayload = {
    name: "PT Tarabatuh Manunggal Baru",
  };

  it("throws NotFoundError if supplier does not exist", async () => {
    mockSupplierRecord = null;
    expect(
      suppliersUpdateService({
        id: "non-existent-uuid",
        payload: patchPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("throws ConflictError if name is already used by another supplier", async () => {
    mockSupplierExistsByName = true;
    expect(
      suppliersUpdateService({
        id: "supp-uuid",
        payload: { name: "Duplicate Name" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("throws ConflictError if initial is already used by another supplier", async () => {
    mockSupplierExistsByInisial = true;
    expect(
      suppliersUpdateService({
        id: "supp-uuid",
        payload: { inisial: "TTM" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("throws ValidationError if category does not exist", async () => {
    mockCategoryExists = false;
    expect(
      suppliersUpdateService({
        id: "supp-uuid",
        payload: { category: "Invalid Category" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("successfully updates supplier fields and logs audit", async () => {
    const result = await suppliersUpdateService({
      id: "supp-uuid",
      payload: patchPayload,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.id).toBe("supp-uuid");
    expect(result.name).toBe("PT TARABATUH MANUNGGAL BARU");

    expect(mockUpdateSupplier.mock.calls).toHaveLength(1);
    expect(mockAuditLog.mock.calls).toHaveLength(1);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("suppliers");
  });
});
