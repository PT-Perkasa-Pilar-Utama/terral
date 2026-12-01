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

mock.module("@/db/client", () => ({
  db: {
    select: mockSelect,
  },
}));

// Load modules AFTER mocking
const { travelAllowanceRatesListService } = await import("./travel-allowance-rates-list.service");
const { travelAllowanceRatesListHandler } = await import("./travel-allowance-rates-list.handler");
const { travelAllowanceRatesListQuerySchema } =
  await import("./travel-allowance-rates-list.schema");

describe("travelAllowanceRatesListService", () => {
  beforeEach(() => {
    mockSelect.mockClear();
    capturedWhereClauses.length = 0;
    mockCountValue = 1;
    mockRowsValue = [];
  });

  const MOCK_DB_ROW = {
    id: "aabbe10f-2c8b-4a01-9a0d-1d2f00005001",
    originLocationId: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001",
    destinationLocationId: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002002",
    vehicleCategoryId: "category-1",
    amount: "500000.00",
    currency: "IDR",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    origin_location: {
      id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001",
      code: "CIAN",
      name: "Cianjur",
    },
    destination_location: {
      id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002002",
      code: "CIAW",
      name: "Ciawi",
    },
    vehicle_category: "DTT BU",
  };

  it("successfully fetches, maps, paginates travel allowance rates", async () => {
    mockCountValue = 5;
    mockRowsValue = [MOCK_DB_ROW];

    const result = await travelAllowanceRatesListService({
      q: "Cianjur",
      isActive: true,
      page: 1,
      limit: 20,
    });

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0]).toEqual({
      id: MOCK_DB_ROW.id,
      origin_location: {
        id: MOCK_DB_ROW.origin_location.id,
        code: MOCK_DB_ROW.origin_location.code,
        name: MOCK_DB_ROW.origin_location.name,
      },
      destination_location: {
        id: MOCK_DB_ROW.destination_location.id,
        code: MOCK_DB_ROW.destination_location.code,
        name: MOCK_DB_ROW.destination_location.name,
      },
      vehicle_category: MOCK_DB_ROW.vehicle_category,
      amount: MOCK_DB_ROW.amount,
      currency: MOCK_DB_ROW.currency,
      is_active: MOCK_DB_ROW.isActive,
    });
    expect(result.meta).toEqual({
      page: 1,
      limit: 20,
      total: 5,
    });
  });

  it("searches all default columns when searchColumns is absent", async () => {
    mockRowsValue = [MOCK_DB_ROW];

    await travelAllowanceRatesListService({
      q: "Cianjur",
      isActive: true,
      page: 1,
      limit: 20,
    });

    const whereCond = capturedWhereClauses[0];
    expect(whereCond).toBeDefined();
    if (!whereCond) throw new Error("Expected where condition");
    const compiled = pgDialect.sqlToQuery(whereCond);
    expect(compiled.sql).toContain('"origin_locations"."name" ilike');
    expect(compiled.sql).toContain('"destination_locations"."name" ilike');
    expect(compiled.sql).toContain('"categories"."name" ilike');
  });

  it("narrows search strictly to selected columns", async () => {
    mockRowsValue = [MOCK_DB_ROW];

    await travelAllowanceRatesListService({
      q: "Ciawi",
      searchColumns: ["destination_location"],
      isActive: true,
      page: 1,
      limit: 20,
    });

    const whereCond = capturedWhereClauses[0];
    expect(whereCond).toBeDefined();
    if (!whereCond) throw new Error("Expected where condition");
    const compiled = pgDialect.sqlToQuery(whereCond);
    expect(compiled.sql).toContain('"destination_locations"."name" ilike');
    expect(compiled.sql).not.toContain('"origin_locations"."name" ilike');
    expect(compiled.sql).not.toContain('"categories"."name" ilike');
  });

  it("matches amount on its digits only, ignoring other characters in the token", async () => {
    mockRowsValue = [MOCK_DB_ROW];

    await travelAllowanceRatesListService({
      q: "Rp150000",
      searchColumns: ["amount"],
      isActive: true,
      page: 1,
      limit: 20,
    });

    const whereCond = capturedWhereClauses[0];
    expect(whereCond).toBeDefined();
    if (!whereCond) throw new Error("Expected where condition");
    const compiled = pgDialect.sqlToQuery(whereCond);
    expect(compiled.sql).toContain('trunc("travel_allowance_rates"."amount")::bigint::text ilike');
    expect(compiled.params).toContain("%150000%");
  });

  it("never matches every row when an amount-only search has a token without digits", async () => {
    mockRowsValue = [MOCK_DB_ROW];

    await travelAllowanceRatesListService({
      q: "jakarta",
      searchColumns: ["amount"],
      isActive: true,
      page: 1,
      limit: 20,
    });

    const whereCond = capturedWhereClauses[0];
    expect(whereCond).toBeDefined();
    if (!whereCond) throw new Error("Expected where condition");
    const compiled = pgDialect.sqlToQuery(whereCond);
    // An empty digit string would become `ilike '%%'`, which matches every row.
    expect(compiled.params).not.toContain("%%");
    expect(compiled.sql).not.toContain("ilike");
    expect(compiled.sql).toContain("false");
  });

  it("keeps searching the text columns when amount gets a token without digits", async () => {
    mockRowsValue = [MOCK_DB_ROW];

    await travelAllowanceRatesListService({
      q: "Cianjur",
      isActive: true,
      page: 1,
      limit: 20,
    });

    const whereCond = capturedWhereClauses[0];
    expect(whereCond).toBeDefined();
    if (!whereCond) throw new Error("Expected where condition");
    const compiled = pgDialect.sqlToQuery(whereCond);
    expect(compiled.sql).toContain('"origin_locations"."name" ilike');
    expect(compiled.sql).toContain("false");
    expect(compiled.params).not.toContain("%%");
  });

  it("validates searchColumns whitelist in schema and rejects unknown keys", () => {
    const valid = travelAllowanceRatesListQuerySchema.safeParse({
      searchColumns: ["origin_location", "category"],
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.searchColumns).toEqual(["origin_location", "category"]);
    }

    const amount = travelAllowanceRatesListQuerySchema.safeParse({
      searchColumns: ["amount"],
    });
    expect(amount.success).toBe(true);

    const invalid = travelAllowanceRatesListQuerySchema.safeParse({
      searchColumns: ["not_a_column"],
    });
    expect(invalid.success).toBe(false);
  });

  it("handles comma-separated searchColumns in handler and returns 400 on invalid key", async () => {
    mockRowsValue = [MOCK_DB_ROW];

    const validReq = new NextRequest(
      "http://localhost/api/v1/master-data/travel-allowance-rates?q=ciawi&searchColumns=origin_location,destination_location",
    );
    const validRes = await travelAllowanceRatesListHandler(validReq);
    expect(validRes.status).toBe(200);
    const whereCond = capturedWhereClauses[0];
    expect(whereCond).toBeDefined();
    if (!whereCond) throw new Error("Expected where condition");
    const compiled = pgDialect.sqlToQuery(whereCond);
    expect(compiled.sql).toContain('"origin_locations"."name" ilike');
    expect(compiled.sql).toContain('"destination_locations"."name" ilike');
    expect(compiled.sql).not.toContain('"categories"."name" ilike');

    const invalidReq = new NextRequest(
      "http://localhost/api/v1/master-data/travel-allowance-rates?q=ciawi&searchColumns=unknown",
    );
    const invalidRes = await travelAllowanceRatesListHandler(invalidReq);
    expect(invalidRes.status).toBe(400);
  });
});
