import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NotFoundError } from "@/lib/errors";

let mockMaterialInDb: Record<string, unknown> | null = null;
const mockDeleteMaterial = mock((id: string) =>
  Promise.resolve([
    {
      id,
      isActive: false,
      code: "SCR-B_d_jpt6x5kw",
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
    const limitFn = (_n: number) => Promise.resolve(mockMaterialInDb ? [mockMaterialInDb] : []);
    const whereFn = () => ({ limit: limitFn });
    const fromChain = {
      innerJoin: () => ({ where: whereFn }),
      where: whereFn,
    };
    return {
      from: () => fromChain,
    };
  }),
  update: () => ({
    set: (_patch: Record<string, unknown>) => ({
      where: (_cond: unknown) => ({
        returning: () => mockDeleteMaterial("material-uuid"),
      }),
    }),
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { materialsDeleteService } = await import("./materials-delete.service");

describe("materialsDeleteService", () => {
  beforeEach(() => {
    mockMaterialInDb = {
      id: "material-uuid",
      code: "SCR-B",
      name: "Screening Item B",
      category: "Material Batu",
      defaultUnit: "ton",
      isActive: true,
    };
    mockDeleteMaterial.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCacheNamespace.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  it("throws NotFoundError if material is missing", async () => {
    mockMaterialInDb = null;
    expect(
      materialsDeleteService({
        id: "missing-uuid",
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(NotFoundError);
  });

  it("successfully soft-deletes material and writes audit log with null afterState", async () => {
    const result = await materialsDeleteService({
      id: "material-uuid",
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.id).toBe("material-uuid");
    expect(result.is_active).toBe(false);

    expect(mockDeleteMaterial).toHaveBeenCalled();

    // Verify audit log
    expect(mockAuditLog).toHaveBeenCalledTimes(1);
    const auditArgs = (
      mockAuditLog.mock.calls[0] as unknown as [
        unknown,
        {
          action: string;
          entityType: string;
          beforeState: Record<string, unknown>;
          afterState: unknown;
        },
      ]
    )[1];
    expect(auditArgs.action).toBe("delete");
    expect(auditArgs.entityType).toBe("material");
    expect(auditArgs.beforeState).toEqual({
      id: "material-uuid",
      is_active: true,
      code: "SCR-B",
    });
    expect(auditArgs.afterState).toEqual({
      code: "SCR-B_d_jpt6x5kw",
    });

    expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("materials");
  });
});
