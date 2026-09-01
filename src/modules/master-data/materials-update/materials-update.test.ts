import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NotFoundError, ConflictError, ValidationError } from "@/lib/errors";
import { categories } from "@/db/schema";
import { hasColumnInChunks } from "@/test-utils/drizzle-condition";

let mockMaterialExists = false;
let mockMaterialNameExists = false;
let mockMaterialInDb: Record<string, unknown> | null = null;
let mockCategoryInDb: Record<string, unknown> | null = null;

const mockUpdateMaterial = mock((id: string, patch: Record<string, unknown>) =>
  Promise.resolve([
    {
      id,
      code: "SCR-B",
      name: mockMaterialInDb?.name,
      categoryId: mockMaterialInDb?.categoryId,
      category: mockMaterialInDb?.category,
      defaultUnit: mockMaterialInDb?.defaultUnit,
      isActive: true,
      createdAt: new Date("2026-01-05T08:00:00Z"),
      updatedAt: new Date("2026-01-05T08:30:00Z"),
      ...patch,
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

let selectCallCount = 0;

const mockDb = {
  transaction: (callback: (tx: unknown) => Promise<unknown>) => callback(mockDb),
  select: mock(() => {
    selectCallCount++;
    return {
      from: (table: unknown) => {
        let mockCapturedWhereCond: unknown = null;
        const limit = (_n: number) => {
          if (table === categories) {
            return Promise.resolve(mockCategoryInDb ? [mockCategoryInDb] : []);
          }
          if (selectCallCount === 1) {
            // Fetch current material (findMaterialById, joined)
            return Promise.resolve(mockMaterialInDb ? [mockMaterialInDb] : []);
          }
          if (hasColumnInChunks(mockCapturedWhereCond, "name")) {
            return Promise.resolve(
              mockMaterialNameExists ? [{ id: "other-id", name: "PT Duplicate" }] : [],
            );
          }
          // Find duplicate code check
          if (mockMaterialExists) {
            return Promise.resolve([{ id: "other-id", code: "SCR-DUP" }]);
          }
          return Promise.resolve([]);
        };
        const whereChain = {
          where: (cond: unknown) => {
            mockCapturedWhereCond = cond;
            return { limit };
          },
        };
        return { innerJoin: () => whereChain, ...whereChain };
      },
    };
  }),
  update: () => ({
    set: (patch: Record<string, unknown>) => ({
      where: (_cond: unknown) => ({
        returning: () => mockUpdateMaterial("material-uuid", patch),
      }),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { materialsUpdateService } = await import("./materials-update.service");

describe("materialsUpdateService", () => {
  beforeEach(() => {
    mockMaterialExists = false;
    mockMaterialNameExists = false;
    selectCallCount = 0;
    mockMaterialInDb = {
      id: "material-uuid",
      code: "SCR-B",
      name: "SCREENING ITEM B",
      categoryId: "cat-uuid",
      category: "Material Batu",
      defaultUnit: "ton",
      isActive: true,
      createdAt: new Date("2026-01-05T08:00:00Z"),
      updatedAt: new Date("2026-01-05T08:00:00Z"),
    };
    mockCategoryInDb = {
      id: "cat-uuid",
      type: "material",
      name: "Material Batu",
      isActive: true,
    };
    mockUpdateMaterial.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  it("throws NotFoundError if material is missing", async () => {
    mockMaterialInDb = null;
    expect(
      materialsUpdateService({
        id: "missing-uuid",
        payload: { name: "SCR Revised" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(NotFoundError);
  });

  it("throws ConflictError if material code is updated to an existing one", async () => {
    mockMaterialExists = true;
    expect(
      materialsUpdateService({
        id: "material-uuid",
        payload: { code: "scr-dup" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ConflictError);
  });

  it("throws ConflictError if material name is updated to an existing one", async () => {
    mockMaterialNameExists = true;
    expect(
      materialsUpdateService({
        id: "material-uuid",
        payload: { name: "SCR Duplicate" },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ConflictError);
  });

  it("returns current material row directly without audit if no fields are changed", async () => {
    const result = await materialsUpdateService({
      id: "material-uuid",
      payload: { name: "SCREENING ITEM B" }, // Same name
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.name).toBe("SCREENING ITEM B");
    expect(mockUpdateMaterial).not.toHaveBeenCalled();
    expect(mockAuditLog).not.toHaveBeenCalled();
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("materials");
  });

  it("successfully updates material and writes audit log with granular diff", async () => {
    const result = await materialsUpdateService({
      id: "material-uuid",
      payload: {
        name: "screening item b revised",
        default_unit: "m3" as const,
      },
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.name).toBe("SCREENING ITEM B REVISED");
    expect(result.default_unit).toBe("m3");

    expect(mockUpdateMaterial).toHaveBeenCalled();

    // Verify audit log
    expect(mockAuditLog).toHaveBeenCalledTimes(1);
    const auditArgs = (
      mockAuditLog.mock.calls[0] as unknown as [
        unknown,
        {
          action: string;
          entityType: string;
          beforeState: Record<string, unknown>;
          afterState: Record<string, unknown>;
        },
      ]
    )[1];
    expect(auditArgs.action).toBe("update");
    expect(auditArgs.entityType).toBe("material");
    expect(auditArgs.beforeState).toEqual({
      id: "material-uuid",
      name: "SCREENING ITEM B",
      default_unit: "ton",
    });
    expect(auditArgs.afterState).toEqual({
      id: "material-uuid",
      name: "SCREENING ITEM B REVISED",
      default_unit: "m3",
    });

    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("materials");
  });

  it("updates category when valid UUID resolves to a different category", async () => {
    mockCategoryInDb = {
      id: "28da169f-c61e-4912-aa0c-25ed4f23f42f",
      type: "material",
      name: "Material Pasir",
      isActive: true,
    };

    const result = await materialsUpdateService({
      id: "material-uuid",
      payload: {
        category: "28da169f-c61e-4912-aa0c-25ed4f23f42f",
      },
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.category).toBe("Material Pasir");
    expect(mockUpdateMaterial).toHaveBeenCalled();
    expect(mockAuditLog).toHaveBeenCalledTimes(1);
    const auditArgs = (
      mockAuditLog.mock.calls[0] as unknown as [
        unknown,
        {
          action: string;
          entityType: string;
          beforeState: Record<string, unknown>;
          afterState: Record<string, unknown>;
        },
      ]
    )[1];
    expect(auditArgs.beforeState).toEqual({
      id: "material-uuid",
      category: "Material Batu",
    });
    expect(auditArgs.afterState).toEqual({
      id: "material-uuid",
      category: "Material Pasir",
    });

    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("materials");
  });

  it("throws ValidationError if category UUID does not match any category", async () => {
    mockCategoryInDb = null;

    expect(
      materialsUpdateService({
        id: "material-uuid",
        payload: {
          category: "00000000-0000-0000-0000-000000000000",
        },
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(ValidationError);
  });

  it("returns current material directly as no-op if category UUID resolves to the same category", async () => {
    mockCategoryInDb = {
      id: "cat-uuid",
      type: "material",
      name: "Material Batu",
      isActive: true,
    };

    const result = await materialsUpdateService({
      id: "material-uuid",
      payload: {
        category: "cat-uuid",
      },
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.category).toBe("Material Batu");
    expect(mockUpdateMaterial).not.toHaveBeenCalled();
    expect(mockAuditLog).not.toHaveBeenCalled();
    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("materials");
  });
});
