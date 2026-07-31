/* eslint-disable unicorn/no-thenable */
import { describe, it, expect, beforeEach, mock } from "bun:test";

// ── Drizzle Mock Chain Builder ──────────────────────────────────────────
function createDrizzleMock(resolveValue: unknown) {
  const chain = {
    from: () => chain,
    leftJoin: () => chain,
    innerJoin: () => chain,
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

// Load the service AFTER mocking
const { travelAllowanceRatesListService } = await import("./travel-allowance-rates-list.service");

describe("travelAllowanceRatesListService", () => {
  beforeEach(() => {
    mockSelect.mockClear();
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
});
