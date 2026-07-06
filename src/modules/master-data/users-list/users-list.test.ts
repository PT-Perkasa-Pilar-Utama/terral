/* eslint-disable unicorn/no-thenable */
import { describe, it, expect, beforeEach, mock } from "bun:test";

// ── Drizzle Mock Chain Builder ──────────────────────────────────────────
function createDrizzleMock(resolveValue: unknown) {
  const chain = {
    from: () => chain,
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
const { usersListService } = await import("./users-list.service");

describe("usersListService", () => {
  beforeEach(() => {
    mockSelect.mockClear();
    mockCountValue = 1;
    mockRowsValue = [];
  });

  const MOCK_DB_ROW = {
    id: "8b3d1a24-2b62-4f7a-8d1c-8c8a31f1a001",
    name: "Super Admin 1",
    username: "Admin1",
    passwordHash: "hash-here",
    role: "super_admin",
    isActive: true,
    createdAt: new Date("2026-01-05T08:00:00Z"),
    updatedAt: new Date("2026-01-05T08:00:00Z"),
  };

  it("successfully fetches, maps, and paginates user rows", async () => {
    mockCountValue = 5;
    mockRowsValue = [MOCK_DB_ROW];

    const result = await usersListService({
      q: "Admin",
      isActive: true,
      page: 1,
      limit: 20,
    });

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0]).toEqual({
      id: MOCK_DB_ROW.id,
      name: MOCK_DB_ROW.name,
      username: MOCK_DB_ROW.username,
      role: "super_admin",
      is_active: MOCK_DB_ROW.isActive,
    });
    expect(result.meta).toEqual({
      page: 1,
      limit: 20,
      total: 5,
    });
  });
});
