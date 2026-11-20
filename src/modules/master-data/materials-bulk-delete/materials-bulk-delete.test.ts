import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NotFoundError } from "@/lib/errors";
import { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";

type MockMaterial = {
  id: string;
  code: string;
  name: string;
  categoryId: string;
  category: string;
  defaultUnit: "ton" | "m3" | "RIT" | "";
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

const mockMaterialRecordMap = new Map<string, MockMaterial>();

function extractId(cond: unknown): string | null {
  if (typeof cond !== "object" || cond === null) return null;
  if (!("queryChunks" in cond) || !Array.isArray(cond.queryChunks)) return null;
  for (const chunk of cond.queryChunks) {
    if (typeof chunk === "object" && chunk !== null && "value" in chunk) {
      if (typeof chunk.value === "string" && chunk.value.length > 5) {
        return chunk.value;
      }
    }
  }
  return null;
}

const mockAuditLog = mock(() => Promise.resolve());
mock.module("@/modules/audit/audit.service", () => ({
  auditService: { log: mockAuditLog },
}));

const mockInvalidateCascadeCache = mock((_entity: string) => Promise.resolve());
mock.module("@/lib/cache", () => ({
  invalidateCascadeCache: mockInvalidateCascadeCache,
}));

const mockDb = {
  transaction: async (callback: (tx: unknown) => Promise<unknown>) => callback(mockDb),
  select: mock((_columns?: unknown) => {
    const whereFn = (cond: unknown) => ({
      limit: (_n: number) => {
        const id = extractId(cond);
        const record = id ? mockMaterialRecordMap.get(id) : undefined;
        return Promise.resolve(record ? [record] : []);
      },
    });
    const fromChain = {
      innerJoin: () => ({
        leftJoin: () => ({ where: whereFn }),
        where: whereFn,
      }),
      leftJoin: () => ({
        leftJoin: () => ({ where: whereFn }),
        where: whereFn,
      }),
      where: whereFn,
    };
    return {
      from: () => fromChain,
    };
  }),
  update: mock(() => ({
    set: (patch: Record<string, unknown>) => ({
      where: (cond: unknown) => ({
        returning: () => {
          const id = extractId(cond);
          const current = id ? mockMaterialRecordMap.get(id) : undefined;
          if (!current || !id) return Promise.resolve([]);
          const updated = {
            ...current,
            ...patch,
            id,
          };
          return Promise.resolve([updated]);
        },
      }),
    }),
  })),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { materialsBulkDeleteService } = await import("./materials-bulk-delete.service");
const { materialsBulkDeleteHandler } = await import("./materials-bulk-delete.handler");

describe("materialsBulkDelete", () => {
  const id1 = "11111111-1111-4111-8111-111111111111";
  const id2 = "22222222-2222-4222-8222-222222222222";
  const authUser: AuthUser = {
    id: "admin-uuid",
    jti: "jti-token",
    role: "super_admin",
  };

  beforeEach(() => {
    mockMaterialRecordMap.clear();
    mockMaterialRecordMap.set(id1, {
      id: id1,
      code: "MAT0001",
      name: "Batu Split",
      categoryId: "cat-1",
      category: "Material Utama",
      defaultUnit: "ton",
      isActive: true,
      createdAt: new Date("2026-01-05T08:00:00Z"),
      updatedAt: new Date("2026-01-05T08:00:00Z"),
    });
    mockMaterialRecordMap.set(id2, {
      id: id2,
      code: "MAT0002",
      name: "Pasir Cor",
      categoryId: "cat-1",
      category: "Material Utama",
      defaultUnit: "m3",
      isActive: true,
      createdAt: new Date("2026-01-05T08:00:00Z"),
      updatedAt: new Date("2026-01-05T08:00:00Z"),
    });

    mockDb.update.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  describe("service", () => {
    it("successfully deletes multiple materials, logs audit, and invalidates cascade cache", async () => {
      const result = await materialsBulkDeleteService({
        ids: [id1, id2],
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      });

      expect(result.count).toBe(2);
      expect(result.ids).toEqual([id1, id2]);
      expect(mockDb.update).toHaveBeenCalledTimes(2);
      expect(mockAuditLog).toHaveBeenCalledTimes(2);
      expect(mockInvalidateCascadeCache).toHaveBeenCalledTimes(1);
      expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("materials");
    });

    it("deduplicates redundant IDs", async () => {
      const result = await materialsBulkDeleteService({
        ids: [id1, id1, id2],
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      });

      expect(result.count).toBe(2);
      expect(result.ids).toEqual([id1, id2]);
      expect(mockDb.update).toHaveBeenCalledTimes(2);
    });

    it("throws NotFoundError if any material does not exist", async () => {
      mockMaterialRecordMap.delete(id2);

      await expect(
        materialsBulkDeleteService({
          ids: [id1, id2],
          actorId: "admin-uuid",
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(NotFoundError);

      expect(mockInvalidateCascadeCache).not.toHaveBeenCalled();
    });

    it("throws NotFoundError if any material is already inactive", async () => {
      const mat2 = mockMaterialRecordMap.get(id2);
      if (mat2) {
        mat2.isActive = false;
      }

      await expect(
        materialsBulkDeleteService({
          ids: [id1, id2],
          actorId: "admin-uuid",
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(NotFoundError);

      expect(mockInvalidateCascadeCache).not.toHaveBeenCalled();
    });
  });

  describe("handler", () => {
    it("returns 200 on valid request", async () => {
      const req = new NextRequest("http://localhost/api/v1/master-data/materials/bulk-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [id1, id2] }),
      });

      const res = await materialsBulkDeleteHandler(req, authUser);
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json).toEqual({
        success: true,
        data: {
          count: 2,
          ids: [id1, id2],
        },
      });
    });

    it("returns 400 on empty ids array", async () => {
      const req = new NextRequest("http://localhost/api/v1/master-data/materials/bulk-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [] }),
      });

      const res = await materialsBulkDeleteHandler(req, authUser);
      expect(res.status).toBe(400);

      const json = await res.json();
      expect(json.success).toBe(false);
    });
  });
});
