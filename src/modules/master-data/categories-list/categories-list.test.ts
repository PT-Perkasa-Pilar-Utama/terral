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
    where: (cond?: SQL) => {
      capturedWhereClauses.push(cond);
      return chain;
    },
    orderBy: () => chain,
    then: (resolve: (val: unknown) => void, reject?: (err: unknown) => void) => {
      return Promise.resolve(resolveValue).then(resolve, reject);
    },
  };
  return chain;
}

let mockRowsValue: unknown[] = [];

const mockSelect = mock(() => {
  return createDrizzleMock(mockRowsValue);
});

mock.module("@/db/client", () => ({
  db: {
    select: mockSelect,
  },
}));

// Load modules AFTER mocking
const { categoriesListService } = await import("./categories-list.service");
const { categoriesListHandler } = await import("./categories-list.handler");
const { categoriesListQuerySchema } = await import("./categories-list.schema");
const { buildCategoryTokenSearch } =
  await import("../master-data-repository-impl/categories.queries");

describe("categoriesListService", () => {
  beforeEach(() => {
    mockSelect.mockClear();
    capturedWhereClauses.length = 0;
    mockRowsValue = [];
  });

  const MOCK_CATEGORY_ROW = {
    id: "f9b8c7d6-e5f4-3a2b-1c0d-9e8f7a6b5c4d",
    type: "customer" as const,
    name: "Perusahaan",
    isActive: true,
    createdAt: new Date("2026-01-05T08:00:00+07:00"),
    updatedAt: new Date("2026-01-05T08:00:00+07:00"),
  };

  it("successfully fetches active categories and maps fields", async () => {
    mockRowsValue = [MOCK_CATEGORY_ROW];

    const result = await categoriesListService({
      type: "customer",
    });

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      id: MOCK_CATEGORY_ROW.id,
      type: MOCK_CATEGORY_ROW.type,
      name: MOCK_CATEGORY_ROW.name,
      is_active: MOCK_CATEGORY_ROW.isActive,
    });
  });

  it("tokenizes multi-word free-order search across name, raw type, and display label", async () => {
    mockRowsValue = [
      {
        ...MOCK_CATEGORY_ROW,
        type: "material" as const,
        name: "Split Batu Alam",
      },
    ];

    await categoriesListService({
      q: "batu split",
    });

    const whereCond = capturedWhereClauses[0];
    expect(whereCond).toBeDefined();
    if (!whereCond) throw new Error("Expected where condition");

    const compiled = pgDialect.sqlToQuery(whereCond);
    expect(compiled.sql).toContain('"categories"."name" ilike');
    expect(compiled.sql).toContain('"categories"."type" ilike');
    expect(compiled.sql).toContain('CASE "categories"."type"');
    expect(compiled.params).toContain("%batu%");
    expect(compiled.params).toContain("%split%");
    expect(compiled.params).toContain("BARANG DAN JASA");
  });

  it("skips search predicate when q is whitespace-only", async () => {
    mockRowsValue = [MOCK_CATEGORY_ROW];

    await categoriesListService({
      q: "   ",
    });

    const whereCond = capturedWhereClauses[0];
    expect(whereCond).toBeDefined();
    if (!whereCond) throw new Error("Expected where condition");

    const compiled = pgDialect.sqlToQuery(whereCond);
    expect(compiled.sql).not.toContain("ilike");
    expect(buildCategoryTokenSearch("")).toBeUndefined();
    expect(buildCategoryTokenSearch("   \t\n ")).toBeUndefined();
  });

  it("validates query params with optional type and q in schema", () => {
    const parsed = categoriesListQuerySchema.safeParse({
      type: "material",
      q: "batu split",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toEqual({
        type: "material",
        q: "batu split",
      });
    }
  });

  it("forwards q and type query params from categoriesListHandler", async () => {
    mockRowsValue = [
      {
        ...MOCK_CATEGORY_ROW,
        type: "material" as const,
        name: "Split Batu Alam",
      },
    ];

    const req = new NextRequest(
      "http://localhost/api/v1/master-data/categories?type=material&q=batu%20split",
    );
    const res = await categoriesListHandler(req);
    expect(res.status).toBe(200);

    const whereCond = capturedWhereClauses[0];
    expect(whereCond).toBeDefined();
    if (!whereCond) throw new Error("Expected where condition");

    const compiled = pgDialect.sqlToQuery(whereCond);
    expect(compiled.params).toContain("material");
    expect(compiled.params).toContain("%batu%");
    expect(compiled.params).toContain("%split%");
  });
});
