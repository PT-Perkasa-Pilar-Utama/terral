import { describe, it, expect, beforeEach, mock } from "bun:test";
import { ConflictError } from "@/lib/errors";
import { categories } from "@/db/schema";
import { hasColumnInChunks } from "@/test-utils/drizzle-condition";

let mockMaterialExistsByCode = false;
let mockMaterialExistsByName = false;

const mockInsertMaterial = mock(
  (vals: { code: string; name: string; category: string; defaultUnit: "ton" | "m3" | "RIT" }) =>
    Promise.resolve([
      {
        id: "new-material-uuid",
        code: vals.code,
        name: vals.name,
        category: vals.category,
        defaultUnit: vals.defaultUnit,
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
  select: () => ({
    from: (table: unknown) => ({
      where: (cond: unknown) => {
        return {
          limit: (_n: number) => {
            if (table === categories) {
              return Promise.resolve([
                { id: "cat-uuid", type: "material", name: "Material Batu", isActive: true },
              ]);
            }
            if (hasColumnInChunks(cond, "name")) {
              return Promise.resolve(mockMaterialExistsByName ? [{ id: "existing-id" }] : []);
            }
            return Promise.resolve(mockMaterialExistsByCode ? [{ id: "existing-id" }] : []);
          },
        };
      },
    }),
  }),
  insert: () => ({
    values: (vals: {
      code: string;
      name: string;
      category: string;
      defaultUnit: "ton" | "m3" | "RIT";
    }) => ({
      returning: () => mockInsertMaterial(vals),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { materialsCreateService } = await import("./materials-create.service");

describe("materialsCreateService", () => {
  beforeEach(() => {
    mockMaterialExistsByCode = false;
    mockMaterialExistsByName = false;
    mockInsertMaterial.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  const validPayload = {
    code: "scr-b",
    name: "screening item b",
    category: "Material Batu",
    default_unit: "ton" as const,
  };

  it("throws ConflictError if material code already exists", async () => {
    mockMaterialExistsByCode = true;
    expect(
      materialsCreateService({
        payload: validPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ConflictError);
  });

  it("throws ConflictError if material name already exists", async () => {
    mockMaterialExistsByName = true;
    expect(
      materialsCreateService({
        payload: validPayload,
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ConflictError);
  });

  it("converts code to uppercase and successfully creates material with audit log", async () => {
    const result = await materialsCreateService({
      payload: validPayload,
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.code).toBe("SCR-B");
    expect(result.name).toBe("SCREENING ITEM B");
    expect(result.category).toBe("Material Batu");
    expect(result.default_unit).toBe("ton");
    expect(result.is_active).toBe(true);

    expect(mockInsertMaterial.mock.calls).toHaveLength(1);
    const calls = mockInsertMaterial.mock.calls;
    const firstCall = calls[0] as [{ code: string }] | undefined;
    expect(firstCall?.[0]?.code).toBe("SCR-B");

    // Verify audit log
    expect(mockAuditLog.mock.calls).toHaveLength(1);
    const auditArgs = (
      mockAuditLog.mock.calls[0] as unknown as [
        unknown,
        {
          action: string;
          entityType: string;
          beforeState: unknown;
          afterState: { code: string; name: string; category: string };
        },
      ]
    )[1];
    expect(auditArgs.action).toBe("create");
    expect(auditArgs.entityType).toBe("material");
    expect(auditArgs.beforeState).toBeNull();
    expect(auditArgs.afterState?.code).toBe("SCR-B");
    expect(auditArgs.afterState?.category).toBe("Material Batu");

    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("materials");
  });
});
