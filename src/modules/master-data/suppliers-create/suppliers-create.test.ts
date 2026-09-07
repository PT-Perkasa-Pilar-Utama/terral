import { describe, it, expect, beforeEach, mock } from "bun:test";
import { categories } from "@/db/schema";

let mockSupplierExistsByName = false;
let mockSupplierExistsByInisial = false;
let mockCategoryExists = true;
let mockLastSupplierCode: string | null = null;

const mockInsertSupplier = mock(
  (vals: { code: string; name: string; inisial: string; categoryId: string }) =>
    Promise.resolve([
      {
        id: "new-supplier-uuid",
        code: vals.code,
        name: vals.name,
        inisial: vals.inisial,
        categoryId: vals.categoryId,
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
      from: (table: unknown) => ({
        where: () => {
          return {
            orderBy: () => ({
              limit: (_n: number) => {
                return Promise.resolve(
                  mockLastSupplierCode ? [{ code: mockLastSupplierCode }] : [],
                );
              },
            }),
            limit: (_n: number) => {
              if (table === categories) {
                return Promise.resolve(
                  mockCategoryExists
                    ? [{ id: "cat-uuid", type: "supplier", name: "Perusahaan", isActive: true }]
                    : [],
                );
              }
              if (mockSupplierExistsByName || mockSupplierExistsByInisial) {
                return Promise.resolve([{ id: "existing-id" }]);
              }
              return Promise.resolve([]);
            },
          };
        },
      }),
    };
  }),
  insert: () => ({
    values: (vals: { code: string; name: string; inisial: string; categoryId: string }) => ({
      returning: () => mockInsertSupplier(vals),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { suppliersCreateService } = await import("./suppliers-create.service");

describe("suppliersCreateService", () => {
  beforeEach(() => {
    mockSupplierExistsByName = false;
    mockSupplierExistsByInisial = false;
    mockCategoryExists = true;
    mockLastSupplierCode = null;
    mockInsertSupplier.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  const validPayload = {
    name: "pt tarabatuh manunggal",
    inisial: "ttm",
    category: "Perusahaan",
  };

  it("throws ConflictError if supplier name already exists", async () => {
    mockSupplierExistsByName = true;
    expect(
      suppliersCreateService({
        payload: validPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("throws ConflictError if supplier initial already exists", async () => {
    mockSupplierExistsByInisial = true;
    expect(
      suppliersCreateService({
        payload: validPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("throws ValidationError if category does not exist", async () => {
    mockCategoryExists = false;
    expect(
      suppliersCreateService({
        payload: validPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow();
  });

  it("successfully generates next SUPPXXXX code and inserts supplier with audit log", async () => {
    mockLastSupplierCode = "SUPP0042";

    const result = await suppliersCreateService({
      payload: validPayload,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.code).toBe("SUPP0043");
    expect(result.name).toBe("PT TARABATUH MANUNGGAL");
    expect(result.inisial).toBe("TTM");
    expect(result.category).toBe("Perusahaan");

    expect(mockInsertSupplier.mock.calls).toHaveLength(1);
    expect(mockAuditLog.mock.calls).toHaveLength(1);
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("suppliers");
  });
});
