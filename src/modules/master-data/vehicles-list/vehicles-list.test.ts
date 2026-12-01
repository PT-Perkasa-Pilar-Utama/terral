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
    innerJoin: () => chain,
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
const { vehiclesListService } = await import("./vehicles-list.service");
const { vehiclesListHandler } = await import("./vehicles-list.handler");
const { vehiclesListQuerySchema } = await import("./vehicles-list.schema");

describe("vehiclesListService", () => {
  beforeEach(() => {
    mockSelect.mockClear();
    mockGetCached.mockClear();
    mockSetCached.mockClear();
    capturedWhereClauses.length = 0;
    mockCountValue = 1;
    mockRowsValue = [];
  });

  const MOCK_DB_ROW = {
    id: "e3a4e10f-2c8b-4a01-9a0d-1d2f00003001",
    plateNumber: "B 9898 AKK",
    vehicleType: "internal",
    category: "DTT BU",
    length: 640,
    width: 235,
    height: 170,
    volume: "25.568",
    supplierId: null,
    supplierName: null,
    capacity: "12 ton",
    isActive: true,
    createdAt: new Date("2026-01-05T08:00:00+07:00"),
    updatedAt: new Date("2026-01-05T08:00:00+07:00"),
  };

  it("successfully fetches, maps, paginates, and caches vehicle rows", async () => {
    mockCountValue = 2;
    mockRowsValue = [MOCK_DB_ROW];

    const result = await vehiclesListService({
      q: "9898",
      isActive: true,
      page: 1,
      limit: 20,
    });

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0]).toEqual({
      id: MOCK_DB_ROW.id,
      plate_number: MOCK_DB_ROW.plateNumber,
      vehicle_type: "internal",
      vehicle_category: "DTT BU",
      length_cm: 640,
      width_cm: 235,
      height_cm: 170,
      volume_m3: 25.568,
      supplier_id: null,
      supplier_name: null,
      capacity: MOCK_DB_ROW.capacity,
      is_active: MOCK_DB_ROW.isActive,
      created_at: MOCK_DB_ROW.createdAt.toISOString(),
      updated_at: MOCK_DB_ROW.updatedAt.toISOString(),
    });
    expect(result.meta).toEqual({
      page: 1,
      limit: 20,
      total: 2,
    });
  });

  it("searches all default columns including canonical plate replace and volume when searchColumns is absent", async () => {
    mockRowsValue = [MOCK_DB_ROW];

    await vehiclesListService({
      q: "b9898",
      isActive: true,
      page: 1,
      limit: 20,
    });

    const whereCond = capturedWhereClauses[0];
    expect(whereCond).toBeDefined();
    if (!whereCond) throw new Error("Expected where condition");
    const compiled = pgDialect.sqlToQuery(whereCond);
    expect(compiled.sql).toContain("replace(\"vehicles\".\"plate_number\", ' ', '') ilike");
    expect(compiled.sql).toContain('"categories"."name" ilike');
    expect(compiled.sql).toContain('"suppliers"."name" ilike');
    expect(compiled.sql).toContain('"vehicles"."volume"::text ilike');
  });

  it("restricts search strictly to selected columns and distinguishes cache keys", async () => {
    mockRowsValue = [MOCK_DB_ROW];

    await vehiclesListService({
      q: "25.5",
      searchColumns: ["volume"],
      isActive: true,
      page: 1,
      limit: 20,
    });

    const whereCond = capturedWhereClauses[0];
    expect(whereCond).toBeDefined();
    if (!whereCond) throw new Error("Expected where condition");
    const compiled = pgDialect.sqlToQuery(whereCond);
    expect(compiled.sql).toContain('"vehicles"."volume"::text ilike');
    expect(compiled.sql).not.toContain('replace("vehicles"."plate_number"');
    expect(compiled.sql).not.toContain('"categories"."name" ilike');
    expect(compiled.sql).not.toContain('"suppliers"."name" ilike');
    expect(mockGetCached).toHaveBeenCalledWith("mdcache:vehicles:25.5:true:1:20:false::::volume");
  });

  it("searches the dimension columns and vehicle type by default", async () => {
    mockRowsValue = [MOCK_DB_ROW];

    await vehiclesListService({
      q: "170",
      isActive: true,
      page: 1,
      limit: 20,
    });

    const whereCond = capturedWhereClauses[0];
    expect(whereCond).toBeDefined();
    if (!whereCond) throw new Error("Expected where condition");
    const compiled = pgDialect.sqlToQuery(whereCond);
    expect(compiled.sql).toContain('"vehicles"."length"::text ilike');
    expect(compiled.sql).toContain('"vehicles"."width"::text ilike');
    expect(compiled.sql).toContain('"vehicles"."height"::text ilike');
    expect(compiled.sql).toContain('"vehicles"."vehicle_type" ilike');
  });

  it("narrows the search to the selected dimension columns only", async () => {
    mockRowsValue = [MOCK_DB_ROW];

    await vehiclesListService({
      q: "640",
      searchColumns: ["length", "width", "height"],
      isActive: true,
      page: 1,
      limit: 20,
    });

    const whereCond = capturedWhereClauses[0];
    expect(whereCond).toBeDefined();
    if (!whereCond) throw new Error("Expected where condition");
    const compiled = pgDialect.sqlToQuery(whereCond);
    expect(compiled.sql).toContain('"vehicles"."length"::text ilike');
    expect(compiled.sql).toContain('"vehicles"."width"::text ilike');
    expect(compiled.sql).toContain('"vehicles"."height"::text ilike');
    expect(compiled.sql).not.toContain('"vehicles"."vehicle_type" ilike');
    expect(compiled.sql).not.toContain('"vehicles"."volume"::text ilike');
    expect(compiled.sql).not.toContain('"categories"."name" ilike');
  });

  it("searches vehicle type alone and keeps the cache key canonical", async () => {
    mockRowsValue = [MOCK_DB_ROW];

    await vehiclesListService({
      q: "internal",
      searchColumns: ["vehicle_type", "length"],
      isActive: true,
      page: 1,
      limit: 20,
    });

    const whereCond = capturedWhereClauses[0];
    expect(whereCond).toBeDefined();
    if (!whereCond) throw new Error("Expected where condition");
    const compiled = pgDialect.sqlToQuery(whereCond);
    expect(compiled.sql).toContain('"vehicles"."vehicle_type" ilike');
    expect(compiled.sql).toContain('"vehicles"."length"::text ilike');
    expect(compiled.sql).not.toContain('"vehicles"."width"::text ilike');
    expect(mockGetCached).toHaveBeenCalledWith(
      "mdcache:vehicles:internal:true:1:20:false::::length,vehicle_type",
    );
  });

  it("validates searchColumns whitelist in schema and rejects unknown keys", () => {
    const valid = vehiclesListQuerySchema.safeParse({
      searchColumns: ["plate_number", "supplier"],
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.searchColumns).toEqual(["plate_number", "supplier"]);
    }

    const invalid = vehiclesListQuerySchema.safeParse({
      searchColumns: ["plate_number", "capacity"],
    });
    expect(invalid.success).toBe(false);

    const dimensions = vehiclesListQuerySchema.safeParse({
      searchColumns: ["length", "width", "height", "vehicle_type"],
    });
    expect(dimensions.success).toBe(true);
  });

  it("handles repeated and comma-separated searchColumns in handler and returns 400 on unknown column", async () => {
    mockRowsValue = [MOCK_DB_ROW];

    const validReq = new NextRequest(
      "http://localhost/api/v1/master-data/vehicles?q=dtt&searchColumns=category&searchColumns=plate_number",
    );
    const validRes = await vehiclesListHandler(validReq);
    expect(validRes.status).toBe(200);
    expect(mockGetCached).toHaveBeenCalledWith(
      "mdcache:vehicles:dtt:true:1:20:false::::category,plate_number",
    );

    const commaReq = new NextRequest(
      "http://localhost/api/v1/master-data/vehicles?q=dtt&searchColumns=plate_number,supplier",
    );
    const commaRes = await vehiclesListHandler(commaReq);
    expect(commaRes.status).toBe(200);
    expect(mockGetCached).toHaveBeenCalledWith(
      "mdcache:vehicles:dtt:true:1:20:false::::plate_number,supplier",
    );

    const invalidReq = new NextRequest(
      "http://localhost/api/v1/master-data/vehicles?q=dtt&searchColumns=bad_col",
    );
    const invalidRes = await vehiclesListHandler(invalidReq);
    expect(invalidRes.status).toBe(400);
  });
});
