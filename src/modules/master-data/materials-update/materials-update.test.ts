import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NotFoundError, ConflictError } from "@/lib/errors";

let mockMaterialExists = false;
let mockMaterialInDb: Record<string, unknown> | null = null;
const mockUpdateMaterial = mock((id: string, patch: Record<string, unknown>) =>
  Promise.resolve([
    {
      id,
      code: "SCR-B",
      name: mockMaterialInDb?.name,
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

let selectCallCount = 0;

const mockDb = {
  transaction: (callback: (tx: unknown) => Promise<unknown>) => callback(mockDb),
  select: mock(() => {
    selectCallCount++;
    const limit = (_n: number) => {
      if (selectCallCount === 1) {
        // Fetch current material (findMaterialById, joined)
        return Promise.resolve(mockMaterialInDb ? [mockMaterialInDb] : []);
      }
      // Find duplicate code check
      if (mockMaterialExists) {
        return Promise.resolve([{ id: "other-id", code: "SCR-DUP" }]);
      }
      return Promise.resolve([]);
    };
    const whereChain = { where: () => ({ limit }) };
    return {
      from: () => ({ innerJoin: () => whereChain, ...whereChain }),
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
    selectCallCount = 0;
    mockMaterialInDb = {
      id: "material-uuid",
      code: "SCR-B",
      name: "Screening Item B",
      category: "Material Batu",
      defaultUnit: "ton",
      isActive: true,
      createdAt: new Date("2026-01-05T08:00:00Z"),
      updatedAt: new Date("2026-01-05T08:00:00Z"),
    };
    mockUpdateMaterial.mockClear();
    mockAuditLog.mockClear();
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

  it("returns current material row directly without audit if no fields are changed", async () => {
    const result = await materialsUpdateService({
      id: "material-uuid",
      payload: { name: "Screening Item B" }, // Same name
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.name).toBe("Screening Item B");
    expect(mockUpdateMaterial).not.toHaveBeenCalled();
    expect(mockAuditLog).not.toHaveBeenCalled();
  });

  it("successfully updates material and writes audit log with granular diff", async () => {
    const result = await materialsUpdateService({
      id: "material-uuid",
      payload: {
        name: "Screening Item B Revised",
        default_unit: "m3" as const,
      },
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(result.name).toBe("Screening Item B Revised");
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
      name: "Screening Item B",
      default_unit: "ton",
    });
    expect(auditArgs.afterState).toEqual({
      id: "material-uuid",
      name: "Screening Item B Revised",
      default_unit: "m3",
    });
  });
});
