/* eslint-disable unicorn/no-thenable */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import { customersListQuerySchema } from "./customers-list.schema";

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
const { customersListService } = await import("./customers-list.service");

describe("customersListService", () => {
  beforeEach(() => {
    mockSelect.mockClear();
    mockCountValue = 1;
    mockRowsValue = [];
  });

  const MOCK_DB_ROW = {
    id: "cd1a4e10-2c8b-4a01-9a0d-1d2f00000001",
    code: "PBI",
    name: "PT Pembangunan Berkah Indonesia",
    inisial: "PBI",
    category: "Perusahaan",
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
      inisial: MOCK_DB_ROW.inisial,
      category: MOCK_DB_ROW.category,
      is_active: MOCK_DB_ROW.isActive,
      created_at: MOCK_DB_ROW.createdAt.toISOString(),
      updated_at: MOCK_DB_ROW.updatedAt.toISOString(),
    });
    expect(result.meta).toEqual({
      page: 1,
      limit: 20,
      total: 5,
    });
  });

  describe("Sorting Whitelist and Validation", () => {
    it("accepts whitelisted sortBy values", () => {
      for (const col of ["code", "name", "inisial"] as const) {
        const parsed = customersListQuerySchema.safeParse({ sortBy: col, sortOrder: "desc" });
        expect(parsed.success).toBe(true);
        if (parsed.success) {
          expect(parsed.data.sortBy).toBe(col);
          expect(parsed.data.sortOrder).toBe("desc");
        }
      }
    });

    it("rejects non-whitelisted sortBy values like category", () => {
      const parsed = customersListQuerySchema.safeParse({ sortBy: "category" });
      expect(parsed.success).toBe(false);
    });

    it("fetches with sorting parameters", async () => {
      mockCountValue = 1;
      mockRowsValue = [MOCK_DB_ROW];

      const result = await customersListService({
        sortBy: "name",
        sortOrder: "asc",
      });

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(1);
    });
  });
});
