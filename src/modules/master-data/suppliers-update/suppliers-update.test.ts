/* eslint-disable */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import { suppliers, categories } from "@/db/schema";
import { hasColumnInChunks } from "@/test-utils/drizzle-condition";

let mockSupplierExistsByName = false;
let mockSupplierRecord: any = null;

const mockUpdateSupplier = mock((id: string, patch: any) =>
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
mock.module("@/lib/cache", () => ({
  getCached: mock(() => Promise.resolve(null)),
  setCached: mock(() => Promise.resolve()),
  invalidateCacheNamespace: mockInvalidateCacheNamespace,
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
            limit: (_n: number) => {
              if (table === categories) {
                return Promise.resolve([
                  { id: "cat-uuid", type: "supplier", name: "Perusahaan", isActive: true },
                ]);
              }
              if (table === suppliers) {
                return Promise.resolve(
                  mockSupplierExistsByName ? [{ id: "existing-other-id" }] : [],
                );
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
    expect(mockInvalidateCacheNamespace).toHaveBeenCalledWith("mdcache:suppliers:*");
  });
});
