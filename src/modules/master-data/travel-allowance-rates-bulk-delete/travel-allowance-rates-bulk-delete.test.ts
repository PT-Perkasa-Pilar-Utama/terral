import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NotFoundError } from "@/lib/errors";
import { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";

type MockTravelAllowanceRate = {
  id: string;
  originLocationId: string;
  destinationLocationId: string;
  vehicleCategoryId: string;
  amount: string;
  currency: string;
  isActive: boolean;
  origin_location: { id: string; code: string; name: string };
  destination_location: { id: string; code: string; name: string };
  vehicle_category: string;
  createdAt: Date;
  updatedAt: Date;
};

const mockRateRecordMap = new Map<string, MockTravelAllowanceRate>();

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

type JoinChain = {
  innerJoin: () => JoinChain;
  leftJoin: () => JoinChain;
  where: (cond: unknown) => { limit: (_n: number) => Promise<MockTravelAllowanceRate[]> };
};

const mockDb = {
  transaction: async (callback: (tx: unknown) => Promise<unknown>) => callback(mockDb),
  select: mock((_columns?: unknown) => {
    const whereFn = (cond: unknown) => ({
      limit: (_n: number) => {
        const id = extractId(cond);
        const record = id ? mockRateRecordMap.get(id) : undefined;
        return Promise.resolve(record ? [record] : []);
      },
    });
    const joinChain: JoinChain = {
      innerJoin: () => joinChain,
      leftJoin: () => joinChain,
      where: whereFn,
    };
    return {
      from: () => joinChain,
    };
  }),
  update: mock(() => ({
    set: (patch: Record<string, unknown>) => ({
      where: (cond: unknown) => ({
        returning: () => {
          const id = extractId(cond);
          const current = id ? mockRateRecordMap.get(id) : undefined;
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

const { travelAllowanceRatesBulkDeleteService } =
  await import("./travel-allowance-rates-bulk-delete.service");
const { travelAllowanceRatesBulkDeleteHandler } =
  await import("./travel-allowance-rates-bulk-delete.handler");

describe("travelAllowanceRatesBulkDelete", () => {
  const id1 = "11111111-1111-4111-8111-111111111111";
  const id2 = "22222222-2222-4222-8222-222222222222";
  const authUser: AuthUser = {
    id: "admin-uuid",
    jti: "jti-token",
    role: "super_admin",
  };

  beforeEach(() => {
    mockRateRecordMap.clear();
    mockRateRecordMap.set(id1, {
      id: id1,
      originLocationId: "orig-1",
      destinationLocationId: "dest-1",
      vehicleCategoryId: "vcat-1",
      amount: "150000",
      currency: "IDR",
      isActive: true,
      origin_location: { id: "orig-1", code: "LOC1", name: "Tambang A" },
      destination_location: { id: "dest-1", code: "LOC2", name: "Pelabuhan B" },
      vehicle_category: "Dump Truck",
      createdAt: new Date("2026-01-05T08:00:00Z"),
      updatedAt: new Date("2026-01-05T08:00:00Z"),
    });
    mockRateRecordMap.set(id2, {
      id: id2,
      originLocationId: "orig-1",
      destinationLocationId: "dest-2",
      vehicleCategoryId: "vcat-1",
      amount: "200000",
      currency: "IDR",
      isActive: true,
      origin_location: { id: "orig-1", code: "LOC1", name: "Tambang A" },
      destination_location: { id: "dest-2", code: "LOC3", name: "Pelabuhan C" },
      vehicle_category: "Dump Truck",
      createdAt: new Date("2026-01-05T08:00:00Z"),
      updatedAt: new Date("2026-01-05T08:00:00Z"),
    });

    mockDb.update.mockClear();
    mockAuditLog.mockClear();
    mockInvalidateCascadeCache.mockClear();
  });

  describe("service", () => {
    it("successfully deletes multiple travel allowance rates, logs audit, and invalidates cascade cache", async () => {
      const result = await travelAllowanceRatesBulkDeleteService({
        ids: [id1, id2],
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      });

      expect(result.count).toBe(2);
      expect(result.ids).toEqual([id1, id2]);
      expect(mockDb.update).toHaveBeenCalledTimes(2);
      expect(mockAuditLog).toHaveBeenCalledTimes(2);
      expect(mockInvalidateCascadeCache).toHaveBeenCalledTimes(1);
      expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("travel-allowance-rates");
    });

    it("deduplicates redundant IDs", async () => {
      const result = await travelAllowanceRatesBulkDeleteService({
        ids: [id1, id1, id2],
        actorId: "admin-uuid",
        ipAddress: "127.0.0.1",
      });

      expect(result.count).toBe(2);
      expect(result.ids).toEqual([id1, id2]);
      expect(mockDb.update).toHaveBeenCalledTimes(2);
    });

    it("throws NotFoundError if any rate does not exist", async () => {
      mockRateRecordMap.delete(id2);

      await expect(
        travelAllowanceRatesBulkDeleteService({
          ids: [id1, id2],
          actorId: "admin-uuid",
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(NotFoundError);

      expect(mockInvalidateCascadeCache).not.toHaveBeenCalled();
    });

    it("throws NotFoundError if any rate is already inactive", async () => {
      const r2 = mockRateRecordMap.get(id2);
      if (r2) {
        r2.isActive = false;
      }

      await expect(
        travelAllowanceRatesBulkDeleteService({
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
      const req = new NextRequest(
        "http://localhost/api/v1/master-data/travel-allowance-rates/bulk-delete",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: [id1, id2] }),
        },
      );

      const res = await travelAllowanceRatesBulkDeleteHandler(req, authUser);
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
      const req = new NextRequest(
        "http://localhost/api/v1/master-data/travel-allowance-rates/bulk-delete",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: [] }),
        },
      );

      const res = await travelAllowanceRatesBulkDeleteHandler(req, authUser);
      expect(res.status).toBe(400);

      const json = await res.json();
      expect(json.success).toBe(false);
    });
  });
});
