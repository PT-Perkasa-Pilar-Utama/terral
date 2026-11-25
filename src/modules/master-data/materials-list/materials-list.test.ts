/* eslint-disable unicorn/no-thenable */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import { NextRequest } from "next/server";

const pgDialect = new PgDialect();
const capturedWhereClauses: Array<SQL | undefined> = [];

// ── Drizzle Mock Chain Builder ──────────────────────────────────────────
function createDrizzleMock(resolveValue: unknown) {
  const chain = {
    from: () => chain,
    leftJoin: () => chain,
    innerJoin: () => chain,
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

const mockGetCached = mock((_key: string) => Promise.resolve(null));
const mockSetCached = mock((_key: string, _val: unknown, _ttl?: number) => Promise.resolve());

mock.module("@/db/client", () => ({
  db: {
    select: mockSelect,
  },
}));

mock.module("@/lib/cache", () => ({
  getCached: mockGetCached,
  setCached: mockSetCached,
  invalidateCacheNamespace: mock(() => Promise.resolve()),
  invalidateCascadeCache: mock(() => Promise.resolve()),
}));

// Load modules AFTER mocking
const { materialsListService } = await import("./materials-list.service");
const { materialsListHandler } = await import("./materials-list.handler");
const { materialsListQuerySchema } = await import("./materials-list.schema");

describe("materialsListService", () => {
  beforeEach(() => {
    mockSelect.mockClear();
    mockGetCached.mockClear();
    mockSetCached.mockClear();
    capturedWhereClauses.length = 0;
    mockCountValue = 1;
    mockRowsValue = [];
  });

  const MOCK_DB_ROW = {
    id: "ab1c4e10-2c8b-4a01-9a0d-1d2f00001001",
    code: "SCR-B",
    name: "Screening Item B",
    category: "Material Batu",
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
      category: "Material Batu",
      default_unit: "ton",
      is_active: MOCK_DB_ROW.isActive,
      created_at: MOCK_DB_ROW.createdAt.toISOString(),
      updated_at: MOCK_DB_ROW.updatedAt.toISOString(),
    });
    expect(result.meta).toEqual({
      page: 1,
      limit: 20,
      total: 3,
    });
  });

  it("searches all default columns when searchColumns is omitted", async () => {
    mockRowsValue = [MOCK_DB_ROW];

    await materialsListService({
      q: "batu",
      isActive: true,
      page: 1,
      limit: 20,
    });

    const whereCond = capturedWhereClauses[0];
    expect(whereCond).toBeDefined();
    if (!whereCond) throw new Error("Expected where condition");
    const compiled = pgDialect.sqlToQuery(whereCond);
    expect(compiled.sql).toContain('"materials"."code" ilike');
    expect(compiled.sql).toContain('"materials"."name" ilike');
    expect(compiled.sql).toContain('"categories"."name" ilike');
  });

  it("restricts search predicate strictly to selected searchColumns and includes them in cache key", async () => {
    mockRowsValue = [MOCK_DB_ROW];

    await materialsListService({
      q: "SCR",
      searchColumns: ["code"],
      isActive: true,
      page: 1,
      limit: 20,
    });

    const whereCond = capturedWhereClauses[0];
    expect(whereCond).toBeDefined();
    if (!whereCond) throw new Error("Expected where condition");
    const compiled = pgDialect.sqlToQuery(whereCond);
    expect(compiled.sql).toContain('"materials"."code" ilike');
    expect(compiled.sql).not.toContain('"materials"."name" ilike');
    expect(compiled.sql).not.toContain('"categories"."name" ilike');
    expect(mockGetCached).toHaveBeenCalledWith("mdcache:materials:SCR:true:1:20:::code");
  });

  it("produces identical cache keys regardless of searchColumns ordering", async () => {
    await materialsListService({
      q: "SCR",
      searchColumns: ["name", "code"],
      isActive: true,
      page: 1,
      limit: 20,
    });
    await materialsListService({
      q: "SCR",
      searchColumns: ["code", "name"],
      isActive: true,
      page: 1,
      limit: 20,
    });

    expect(mockGetCached.mock.calls[0]?.[0]).toBe("mdcache:materials:SCR:true:1:20:::code,name");
    expect(mockGetCached.mock.calls[1]?.[0]).toBe("mdcache:materials:SCR:true:1:20:::code,name");
  });

  it("validates searchColumns whitelist in schema and rejects unknown keys", () => {
    const valid = materialsListQuerySchema.safeParse({ searchColumns: ["code", "category"] });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.searchColumns).toEqual(["code", "category"]);
    }

    const invalid = materialsListQuerySchema.safeParse({ searchColumns: ["code", "default_unit"] });
    expect(invalid.success).toBe(false);
  });

  it("handles repeated and comma-separated searchColumns in handler and rejects invalid keys with 400", async () => {
    mockRowsValue = [MOCK_DB_ROW];

    const repeatedReq = new NextRequest(
      "http://localhost/api/v1/master-data/materials?q=batu&searchColumns=name&searchColumns=category",
    );
    const repeatedRes = await materialsListHandler(repeatedReq);
    expect(repeatedRes.status).toBe(200);
    expect(mockGetCached).toHaveBeenCalledWith("mdcache:materials:batu:true:1:20:::category,name");

    const invalidReq = new NextRequest(
      "http://localhost/api/v1/master-data/materials?q=batu&searchColumns=invalid_col",
    );
    const invalidRes = await materialsListHandler(invalidReq);
    expect(invalidRes.status).toBe(400);
  });
});
