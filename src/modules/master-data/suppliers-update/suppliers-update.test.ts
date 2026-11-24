import { describe, it, expect, beforeEach, mock } from "bun:test";
import { suppliers, categories } from "@/db/schema";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { hasColumnInChunks } from "@/test-utils/drizzle-condition";

let mockSupplierExistsByCode = false;
let mockSupplierExistsByName = false;
let mockSupplierExistsByInisial = false;
let mockCategoryExists = true;
let mockLastSupplierCode: string | null = "SUPP0005";
let mockUpdateError: unknown = null;
let mockSupplierRecord: Record<string, unknown> | null = null;

const mockUpdateSupplier = mock(
  (id: string, patch: { code?: string; name?: string; inisial?: string; categoryId?: string }) => {
    if (mockUpdateError) {
      return Promise.reject(mockUpdateError);
    }
    return Promise.resolve([
      {
        id,
        code: patch.code ?? "SUPP0004",
        name: patch.name ?? "PT TARABATUH MANUNGGAL",
        inisial: patch.inisial ?? "TTM",
        categoryId: patch.categoryId ?? "cat-uuid",
        isActive: true,
        createdAt: new Date("2026-01-05T08:00:00Z"),
        updatedAt: new Date("2026-01-05T08:30:00Z"),
      },
    ]);
  },
);

const mockAuditLog = mock((_tx: unknown, _entry: Record<string, unknown>) => Promise.resolve());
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
        where: (cond: unknown) => {
          return {
            orderBy: () => ({
              limit: () =>
                Promise.resolve(mockLastSupplierCode ? [{ code: mockLastSupplierCode }] : []),
            }),
            limit: (_n: number) => {
              if (table === categories) {
                return Promise.resolve(
                  mockCategoryExists
                    ? [{ id: "cat-uuid", type: "supplier", name: "Perusahaan", isActive: true }]
                    : [],
                );
              }
              if (table === suppliers) {
                if (hasColumnInChunks(cond, "code")) {
                  return Promise.resolve(
                    mockSupplierExistsByCode ? [{ id: "existing-other-id" }] : [],
                  );
                }
                if (hasColumnInChunks(cond, "inisial")) {
                  return Promise.resolve(
                    mockSupplierExistsByInisial ? [{ id: "existing-other-id" }] : [],
                  );
                }
                if (mockSupplierExistsByName) {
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
    set: (patch: { code?: string; name?: string; inisial?: string; categoryId?: string }) => ({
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
    mockSupplierExistsByCode = false;
    mockSupplierExistsByName = false;
    mockSupplierExistsByInisial = false;
    mockCategoryExists = true;
    mockLastSupplierCode = "SUPP0005";
    mockUpdateError = null;
    mockSupplierRecord = {
      id: "supp-uuid",
      code: "SUPP0004",
      name: "PT TARABATUH MANUNGGAL",
      inisial: "TTM",
      categoryId: "cat-uuid",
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
    await expect(
      suppliersUpdateService({
        id: "non-existent-uuid",
        payload: patchPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(NotFoundError);
  });

  it("throws ConflictError if name is already used by another supplier", async () => {
    mockSupplierExistsByName = true;
    await expect(
      suppliersUpdateService({
        id: "supp-uuid",
        payload: { name: "Duplicate Name" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ConflictError);
  });

  it("throws ConflictError if initial is already used by another supplier", async () => {
    mockSupplierExistsByInisial = true;
    await expect(
      suppliersUpdateService({
        id: "supp-uuid",
        payload: { inisial: "DUP" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ConflictError);
  });

  it("throws ValidationError if category does not exist", async () => {
    mockCategoryExists = false;
    await expect(
      suppliersUpdateService({
        id: "supp-uuid",
        payload: { category: "Invalid Category" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ValidationError);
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

  it("updates supplier code to valid gap-filling code and records code diff in audit log", async () => {
    const result = await suppliersUpdateService({
      id: "supp-uuid",
      payload: { code: "SUPP0002" },
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.code).toBe("SUPP0002");
    expect(mockUpdateSupplier).toHaveBeenCalledTimes(1);
    expect(mockAuditLog).toHaveBeenCalledTimes(1);
    const auditCall = mockAuditLog.mock.calls[0];
    const auditPayload =
      Array.isArray(auditCall) && auditCall.length > 1 ? auditCall[1] : undefined;
    expect(auditPayload).toMatchObject({
      action: "update",
      entityType: "supplier",
      beforeState: { id: "supp-uuid", code: "SUPP0004" },
      afterState: { id: "supp-uuid", code: "SUPP0002" },
    });
  });

  it("treats unchanged supplier code as no-op without calling update", async () => {
    const result = await suppliersUpdateService({
      id: "supp-uuid",
      payload: { code: "SUPP0004" },
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.code).toBe("SUPP0004");
    expect(mockUpdateSupplier).not.toHaveBeenCalled();
    expect(mockAuditLog).not.toHaveBeenCalled();
  });

  it("rejects code <= 0 or >= nextNumber with ValidationError", async () => {
    await expect(
      suppliersUpdateService({
        id: "supp-uuid",
        payload: { code: "SUPP0000" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ValidationError);

    await expect(
      suppliersUpdateService({
        id: "supp-uuid",
        payload: { code: "SUPP0006" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ValidationError);
  });

  it("throws ConflictError if updated code is used by another active supplier", async () => {
    mockSupplierExistsByCode = true;
    await expect(
      suppliersUpdateService({
        id: "supp-uuid",
        payload: { code: "SUPP0002" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ConflictError);
  });

  it("maps concurrent ux_suppliers_code violation on update to ConflictError", async () => {
    mockUpdateError = Object.assign(new Error("Failed query"), {
      cause: Object.assign(new Error("duplicate key"), {
        code: "ERR_POSTGRES_SERVER_ERROR",
        errno: "23505",
        constraint: "ux_suppliers_code",
      }),
    });

    await expect(
      suppliersUpdateService({
        id: "supp-uuid",
        payload: { code: "SUPP0002" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ConflictError);
  });
});
