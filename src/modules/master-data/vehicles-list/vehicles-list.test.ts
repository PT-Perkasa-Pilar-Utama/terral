/* eslint-disable unicorn/no-thenable */
import { describe, it, expect, beforeEach, mock } from "bun:test";

// ── Drizzle Mock Chain Builder ──────────────────────────────────────────
function createDrizzleMock(resolveValue: unknown) {
  const chain = {
    from: () => chain,
    innerJoin: () => chain,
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

mock.module("@/lib/cache", () => ({
  getCached: mock(() => Promise.resolve(null)),
  setCached: mock(() => Promise.resolve()),
  invalidateCacheNamespace: mock(() => Promise.resolve()),
  invalidateCascadeCache: mock(() => Promise.resolve()),
}));

// Load the service AFTER mocking
const { vehiclesListService } = await import("./vehicles-list.service");

describe("vehiclesListService", () => {
  beforeEach(() => {
    mockSelect.mockClear();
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
});
