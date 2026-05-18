/* eslint-disable unicorn/no-thenable */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import type { customersListResponse } from "./customers-list.schema";

// ── Drizzle Mock Chain Builder ──────────────────────────────────────────
function createDrizzleMock(resolveValue: unknown) {
  const chain = {
    from: () => chain,
    leftJoin: () => chain,
    where: () => chain,
    orderBy: () => chain,
    limit: () => chain,
    offset: () => chain,
    then: (resolve: (val: unknown) => void, reject?: (err: unknown) => void) => {
      return Promise.resolve(resolveValue).then(resolve, reject);
    },
  };
  return chain;
}

let mockCountValue = 1;
let mockRowsValue: unknown[] = [];

const mockSelect = mock((arg?: unknown) => {
  if (arg && typeof arg === "object" && "count" in arg) {
    return createDrizzleMock([{ count: mockCountValue }]);
  }
  return createDrizzleMock(mockRowsValue);
});

mock.module("@/db/client", () => ({
  db: {
    select: mockSelect,
  },
}));

// ── Redis Mock ──────────────────────────────────────────────────────────
const mockRedisGet = mock(() => Promise.resolve<string | null>(null));
const mockRedisSet = mock(() => Promise.resolve("OK"));

mock.module("@/lib/redis", () => ({
  redis: {
    get: mockRedisGet,
    set: mockRedisSet,
  },
}));

// Load the service AFTER mocking
const { customersListService } = await import("./customers-list.service");

describe("customersListService", () => {
  beforeEach(() => {
    mockSelect.mockClear();
    mockRedisGet.mockClear();
    mockRedisSet.mockClear();
    mockCountValue = 1;
    mockRowsValue = [];
  });

  const MOCK_DB_ROW = {
    id: "cd1a4e10-2c8b-4a01-9a0d-1d2f00000001",
    code: "PBI",
    name: "PT Pembangunan Berkah Indonesia",
    address: "Jl. Sudirman No. 1, Jakarta",
    contact: "Bapak Budi 0812-9000-0001",
    isActive: true,
    createdAt: new Date("2026-01-05T08:00:00+07:00"),
    updatedAt: new Date("2026-01-05T08:00:00+07:00"),
  };

  it("successfully fetches, maps, paginates, and caches customer rows", async () => {
    mockCountValue = 5;
    mockRowsValue = [MOCK_DB_ROW];

    const result = await customersListService({
      q: "PBI",
      isActive: true,
      page: 1,
      limit: 20,
    });

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0]).toEqual({
      id: MOCK_DB_ROW.id,
      code: MOCK_DB_ROW.code,
      name: MOCK_DB_ROW.name,
      address: MOCK_DB_ROW.address,
      contact: MOCK_DB_ROW.contact,
      is_active: MOCK_DB_ROW.isActive,
      created_at: MOCK_DB_ROW.createdAt.toISOString(),
      updated_at: MOCK_DB_ROW.updatedAt.toISOString(),
    });
    expect(result.meta).toEqual({
      page: 1,
      limit: 20,
      total: 5,
    });

    expect(mockRedisGet).toHaveBeenCalled();
    expect(mockRedisSet).toHaveBeenCalled();
  });

  it("serves from cache if present", async () => {
    const cachedResponse: customersListResponse = {
      success: true,
      data: [
        {
          id: "cached-id",
          code: "CACHED",
          name: "Cached Customer",
          address: null,
          contact: null,
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ],
      meta: { page: 1, limit: 20, total: 1 },
    };

    mockRedisGet.mockReturnValue(Promise.resolve(JSON.stringify(cachedResponse)));

    const result = await customersListService({ q: "cache-hit" });

    expect(result).toEqual(cachedResponse);
    expect(mockSelect).not.toHaveBeenCalled();
    expect(mockRedisSet).not.toHaveBeenCalled();
  });
});
