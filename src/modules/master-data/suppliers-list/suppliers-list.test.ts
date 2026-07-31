import { describe, it, expect, beforeEach, mock } from "bun:test";

let mockSuppliersList: Record<string, unknown>[] = [];
let mockTotalCount = 0;

const mockDb = {
  select: mock((fields: unknown) => {
    const isCount = fields && typeof fields === "object" && "count" in fields;
    return {
      from: () => ({
        innerJoin: () => ({
          where: () => {
            if (isCount) {
              return Promise.resolve([{ count: mockTotalCount }]);
            }
            return {
              orderBy: () => ({
                limit: () => ({
                  offset: () => Promise.resolve(mockSuppliersList),
                }),
              }),
            };
          },
        }),
      }),
    };
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { suppliersListService } = await import("./suppliers-list.service");

describe("suppliersListService", () => {
  beforeEach(() => {
    mockSuppliersList = [
      {
        id: "supp-uuid",
        code: "SUPP0001",
        name: "PT TARABATUH MANUNGGAL",
        inisial: "TTM",
        category: "Perusahaan",
        isActive: true,
        createdAt: new Date("2026-01-05T08:00:00Z"),
        updatedAt: new Date("2026-01-05T08:00:00Z"),
      },
    ];
    mockTotalCount = 1;
    mockDb.select.mockClear();
  });

  it("returns collection envelope on happy path", async () => {
    const result = await suppliersListService({
      q: "",
      is_active: true,
      page: 1,
      limit: 20,
    });

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0]?.code).toBe("SUPP0001");
    expect(result.meta.total).toBe(1);
    expect(result.meta.page).toBe(1);
  });
});
