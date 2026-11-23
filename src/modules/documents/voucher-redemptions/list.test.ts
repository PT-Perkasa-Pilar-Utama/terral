import { describe, it, expect, beforeEach, mock } from "bun:test";

let mockRedemptionRows: Record<string, unknown>[] = [];
let mockTotalsRow: Record<string, unknown> = { count: 0, sum: null };
let mockAdditionalVouchers: Record<string, unknown>[] = [];

mock.module("@/db/client", () => {
  const buildSelectChain = (getResults: () => Record<string, unknown>[]) => {
    const chain: Record<string, unknown> = {
      from: () => chain,
      innerJoin: () => chain,
      leftJoin: () => chain,
      where: () => chain,
      orderBy: () => chain,
      limit: () => chain,
      offset: () => Promise.resolve(getResults()),
      // eslint-disable-next-line unicorn/no-thenable
      then: (resolve: (val: Record<string, unknown>[]) => void) => resolve(getResults()),
    };
    return chain;
  };

  const selectMock = (fields: Record<string, unknown>) => {
    if (fields && (fields.count !== undefined || fields.sum !== undefined)) {
      return buildSelectChain(() => [mockTotalsRow]);
    }
    if (fields && fields.issuedAt !== undefined && fields.workOrderNumber === undefined) {
      return buildSelectChain(() => mockAdditionalVouchers);
    }
    return buildSelectChain(() => mockRedemptionRows);
  };

  return {
    db: {
      select: selectMock,
    },
  };
});

// Import service after mocks are defined
const { listVoucherRedemptionsService } = await import("./list.service");

describe("listVoucherRedemptionsService", () => {
  beforeEach(() => {
    mockRedemptionRows = [];
    mockTotalsRow = { count: 0, sum: null };
    mockAdditionalVouchers = [];
  });

  it("returns paginated redemption list and totals successfully", async () => {
    mockTotalsRow = { count: 2, sum: "750000.00" };
    mockRedemptionRows = [
      {
        id: "v-1",
        workOrderId: "wo-1",
        type: "primary",
        amount: "500000.00",
        status: "redeemed",
        issuedAt: new Date("2026-06-01T08:00:00Z"),
        redeemedAt: new Date("2026-06-01T10:00:00Z"),
        workOrderNumber: "260601-0001",
        receivedByName: "Driver A",
        redeemedByName: "Cashier X",
      },
      {
        id: "v-2",
        workOrderId: "wo-1",
        type: "additional",
        amount: "250000.00",
        status: "redeemed",
        issuedAt: new Date("2026-06-01T09:00:00Z"),
        redeemedAt: new Date("2026-06-01T11:00:00Z"),
        workOrderNumber: "260601-0001",
        receivedByName: "Driver B (Joko)",
        redeemedByName: "Cashier X",
      },
    ];

    mockAdditionalVouchers = [
      {
        id: "v-2",
        workOrderId: "wo-1",
        issuedAt: new Date("2026-06-01T09:00:00Z"),
      },
    ];

    const result = await listVoucherRedemptionsService({
      page: 1,
      limit: 20,
    });

    expect(result.totals.total_redemptions_count).toBe(2);
    expect(result.totals.total_redeemed_amount).toBe(750000);
    expect(result.items.length).toBe(2);

    expect(result.items[0]?.voucher_number).toBe("VCH-260601-0001");
    expect(result.items[0]?.received_by_name).toBe("Driver A");
    expect(result.items[1]?.voucher_number).toBe("VCH-260601-0001-T1");
    expect(result.items[1]?.received_by_name).toBe("Driver B (Joko)");
  });
});
