/* eslint-disable unicorn/no-thenable */
import { describe, it, expect, beforeEach, mock } from "bun:test";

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
const { materialsListService } = await import("./materials-list.service");

describe("materialsListService", () => {
  beforeEach(() => {
    mockSelect.mockClear();
    mockRedisGet.mockClear();
    mockRedisSet.mockClear();
    mockCountValue = 1;
    mockRowsValue = [];
  });

  const MOCK_DB_ROW = {
    id: "ab1c4e10-2c8b-4a01-9a0d-1d2f00001001",
    code: "SCR-B",
    name: "Screening Item B",
    defaultUnit: "ton",
    isActive: true,
    createdAt: new Date("2026-01-05T08:00:00+07:00"),
    updatedAt: new Date("2026-01-05T08:00:00+07:00"),
  };

  it("successfully fetches, maps, paginates, and caches material rows", async () => {
    mockCountValue = 3;
    mockRowsValue = [MOCK_DB_ROW];

    const result = await materialsListService({
      q: "SCR",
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
      default_unit: MOCK_DB_ROW.defaultUnit as "ton" | "m3",
      is_active: MOCK_DB_ROW.isActive,
      created_at: MOCK_DB_ROW.createdAt.toISOString(),
      updated_at: MOCK_DB_ROW.updatedAt.toISOString(),
    });
    expect(result.meta).toEqual({
      page: 1,
      limit: 20,
      total: 3,
    });

    expect(mockRedisGet).toHaveBeenCalled();
    expect(mockRedisSet).toHaveBeenCalled();
  });
});
