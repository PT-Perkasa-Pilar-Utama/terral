/* eslint-disable unicorn/no-thenable */
import { describe, it, expect, beforeEach, mock } from "bun:test";

// ── Drizzle Mock Chain Builder ──────────────────────────────────────────
function createDrizzleMock(resolveValue: unknown) {
  const chain = {
    from: () => chain,
    where: () => chain,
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

// Load the service AFTER mocking
const { categoriesListService } = await import("./categories-list.service");

describe("categoriesListService", () => {
  beforeEach(() => {
    mockSelect.mockClear();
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
});
