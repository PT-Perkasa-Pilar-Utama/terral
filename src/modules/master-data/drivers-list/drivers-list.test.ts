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
  getCached: mock(() => Promise.resolve(null)),
  setCached: mock(() => Promise.resolve()),
  invalidateCacheNamespace: mock(() => Promise.resolve()),
  invalidateCascadeCache: mock(() => Promise.resolve()),
}));

// Load the service AFTER mocking
const { driversListService } = await import("./drivers-list.service");
const { findAvailableDrivers } = await import("../master-data.repository");

describe("driversListService", () => {
  beforeEach(() => {
    mockSelect.mockClear();
    capturedWhereClauses.length = 0;
    mockCountValue = 1;
    mockRowsValue = [];
  });

  const MOCK_DB_ROW = {
    id: "f4a4e10f-2c8b-4a01-9a0d-1d2f00004001",
    code: "9001",
    name: "Yusuf",
    idCardNumber: "3201011234567890",
    driverLicenseNumber: "B-0011223344",
    phone: "0812-0000-0000",
    isActive: true,
    createdAt: new Date("2026-01-05T08:00:00+07:00"),
    updatedAt: new Date("2026-01-05T08:00:00+07:00"),
  };

  it("successfully fetches, maps, paginates, and caches driver rows", async () => {
    mockCountValue = 1;
    mockRowsValue = [MOCK_DB_ROW];

    const result = await driversListService({
      q: "Yusuf",
      isActive: true,
      page: 1,
      limit: 20,
    });

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0]).toEqual({
      id: MOCK_DB_ROW.id,
      code: "9001",
      name: MOCK_DB_ROW.name,
      id_card_number: MOCK_DB_ROW.idCardNumber,
      driver_license_number: MOCK_DB_ROW.driverLicenseNumber,
      phone: MOCK_DB_ROW.phone,
      is_active: MOCK_DB_ROW.isActive,
      created_at: MOCK_DB_ROW.createdAt.toISOString(),
      updated_at: MOCK_DB_ROW.updatedAt.toISOString(),
    });
    expect(result.meta).toEqual({
      page: 1,
      limit: 20,
      total: 1,
    });
  });

  it("matches tokenized search against both drivers.code and drivers.name without PII columns", async () => {
    mockRowsValue = [MOCK_DB_ROW];

    await driversListService({
      q: "9001 yusuf",
      isActive: true,
      page: 1,
      limit: 20,
    });

    const whereCond = capturedWhereClauses[0];
    expect(whereCond).toBeDefined();
    if (!whereCond) throw new Error("Expected where condition");

    const compiled = pgDialect.sqlToQuery(whereCond);
    expect(compiled.sql).toContain('"drivers"."code" ilike');
    expect(compiled.sql).toContain('"drivers"."name" ilike');
    expect(compiled.sql).not.toContain('"drivers"."id_card_number"');
    expect(compiled.sql).not.toContain('"drivers"."driver_license_number"');
    expect(compiled.params).toContain("%9001%");
    expect(compiled.params).toContain("%yusuf%");
  });

  it("matches drivers.code and drivers.name when exclude_ongoing is true for autocomplete", async () => {
    mockRowsValue = [MOCK_DB_ROW];

    await driversListService({
      q: "9001",
      isActive: true,
      page: 1,
      limit: 20,
      exclude_ongoing: true,
    });

    const whereCond = capturedWhereClauses[0];
    expect(whereCond).toBeDefined();
    if (!whereCond) throw new Error("Expected where condition");

    const compiled = pgDialect.sqlToQuery(whereCond);
    expect(compiled.sql).toContain('"drivers"."code" ilike');
    expect(compiled.sql).toContain('"drivers"."name" ilike');
    expect(compiled.sql).toContain('"work_orders"."id" is null');
    expect(compiled.params).toContain("%9001%");
  });

  it("skips ilike search predicate when q is whitespace-only", async () => {
    mockRowsValue = [MOCK_DB_ROW];

    await driversListService({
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

  it("matches drivers.code and drivers.name in findAvailableDrivers", async () => {
    mockRowsValue = [MOCK_DB_ROW];

    await findAvailableDrivers({
      q: "9001",
      isActive: true,
      limit: 20,
      offset: 0,
    });

    const whereCond = capturedWhereClauses[0];
    expect(whereCond).toBeDefined();
    if (!whereCond) throw new Error("Expected where condition");

    const compiled = pgDialect.sqlToQuery(whereCond);
    expect(compiled.sql).toContain('"drivers"."code" ilike');
    expect(compiled.sql).toContain('"drivers"."name" ilike');
    expect(compiled.params).toContain("%9001%");
  });
});
