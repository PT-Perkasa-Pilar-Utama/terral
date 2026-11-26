/* eslint-disable unicorn/no-thenable */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";

const pgDialect = new PgDialect();
const capturedWhereClauses: Array<SQL | undefined> = [];

// ── Drizzle Mock Chain Builder ──────────────────────────────────────────
function createDrizzleMock(resolveValue: unknown) {
  const chain = {
    from: () => chain,
    leftJoin: () => chain,
    where: (cond?: SQL) => {
      capturedWhereClauses.push(cond);
      return chain;
    },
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

mock.module("@/lib/cache", () => ({
  getCached: () => Promise.resolve(null),
  setCached: () => Promise.resolve(),
  invalidateCacheNamespace: () => Promise.resolve(),
  invalidateCascadeCache: () => Promise.resolve(),
}));

// Load the service AFTER mocking
const { locationsListService } = await import("./locations-list.service");

describe("locationsListService", () => {
  beforeEach(() => {
    mockSelect.mockClear();
    capturedWhereClauses.length = 0;
    mockCountValue = 1;
    mockRowsValue = [];
  });

  const MOCK_DB_ROW = {
    id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001",
    code: "CIAN",
    name: "Cianjur",
    type: "bidirectional",
    isActive: true,
    createdAt: new Date("2026-01-05T08:00:00+07:00"),
    updatedAt: new Date("2026-01-05T08:00:00+07:00"),
  };

  it("successfully fetches, maps, paginates, and caches location rows", async () => {
    mockCountValue = 4;
    mockRowsValue = [MOCK_DB_ROW];

    const result = await locationsListService({
      q: "CIAN",
      isActive: true,
      page: 1,
      limit: 20,
      type: "origin,bidirectional",
    });

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0]).toEqual({
      id: MOCK_DB_ROW.id,
      code: MOCK_DB_ROW.code,
      name: MOCK_DB_ROW.name,
      type: "bidirectional",
      is_active: MOCK_DB_ROW.isActive,
      created_at: MOCK_DB_ROW.createdAt.toISOString(),
      updated_at: MOCK_DB_ROW.updatedAt.toISOString(),
    });
    expect(result.meta).toEqual({
      page: 1,
      limit: 20,
      total: 4,
    });
  });

  it("matches tokenized search against both locations.code and locations.name", async () => {
    mockRowsValue = [MOCK_DB_ROW];

    await locationsListService({
      q: "CIAN tambang",
      isActive: true,
      page: 1,
      limit: 20,
      type: "origin,bidirectional",
    });

    const whereCond = capturedWhereClauses[0];
    expect(whereCond).toBeDefined();
    if (!whereCond) throw new Error("Expected where condition");

    const compiled = pgDialect.sqlToQuery(whereCond);
    expect(compiled.sql).toContain('"locations"."code" ilike');
    expect(compiled.sql).toContain('"locations"."name" ilike');
    expect(compiled.params).toContain("%cian%");
    expect(compiled.params).toContain("%tambang%");
  });

  it("skips ilike search predicate when q is whitespace-only", async () => {
    mockRowsValue = [MOCK_DB_ROW];

    await locationsListService({
      q: "   ",
      isActive: true,
      page: 1,
      limit: 20,
    });

    const whereCond = capturedWhereClauses[0];
    expect(whereCond).toBeDefined();
    if (!whereCond) throw new Error("Expected where condition");

    const compiled = pgDialect.sqlToQuery(whereCond);
    expect(compiled.sql).not.toContain("ilike");
  });
});
