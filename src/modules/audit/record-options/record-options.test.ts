import { describe, it, expect, mock } from "bun:test";

const mockRows = [
  {
    workOrderNumber: "260110-0017",
    displayNumber: "TM.INT.260110-0017",
    changeCount: 4,
    lastChangedAt: new Date("2025-12-04T09:15:00.000Z"),
  },
];

mock.module("../../../db/client", () => ({
  db: {
    select: mock(() => ({
      from: () => ({
        innerJoin: () => ({
          where: () => ({
            groupBy: () => ({
              orderBy: () => ({
                limit: () => Promise.resolve(mockRows),
              }),
            }),
          }),
        }),
      }),
    })),
  },
}));

// Import service after mocking db
const { recordOptionsService } = await import("./record-options.service");

describe("recordOptionsService", () => {
  it("successfully returns formatted distinct record options", async () => {
    const result = await recordOptionsService({ q: "", limit: 20 });
    expect(result.success).toBe(true);
    expect(result.data.length).toBe(1);

    const firstOption = result.data[0];
    expect(firstOption).toBeDefined();
    expect(firstOption?.record_id).toBe("TM.INT.260110-0017");
    expect(firstOption?.work_order_number).toBe("260110-0017");
    expect(firstOption?.change_count).toBe(4);
    expect(firstOption?.last_changed_at).toBe("2025-12-04T09:15:00.000Z");

    expect(result.meta.limit).toBe(20);
    expect(result.meta.total).toBe(1);
  });
});
