import { describe, it, expect, mock, beforeEach } from "bun:test";

let mockWorkOrdersList: Array<Record<string, unknown>> = [];
let mockTotalCount = 0;

// Mock db client
mock.module("@/db/client", () => {
  const selectMock = (fields: unknown) => {
    const isCountSelect = fields && typeof fields === "object" && "total" in fields;

    const queryMock = {
      from: () => queryMock,
      innerJoin: () => queryMock,
      leftJoin: () => queryMock,
      orderBy: () => queryMock,
      limit: () => queryMock,
      as: () => queryMock,
      where: (_clause: unknown) => {
        if (isCountSelect) {
          return Promise.resolve([{ total: mockTotalCount }]);
        }
        return queryMock;
      },
      offset: async () => {
        return mockWorkOrdersList;
      },
    };

    return queryMock;
  };

  return {
    db: {
      select: selectMock,
      selectDistinctOn: selectMock,
      transaction: (fn: (tx: unknown) => unknown) =>
        fn({ select: selectMock, selectDistinctOn: selectMock }),
    },
  };
});

const { listService } = await import("./list.service");

const mockItem = {
  id: "11112222-3333-4444-9555-666677770017",
  work_order_number: "260110-0017",
  display_number: null,
  delivery_note_number: "2600018",
  delivery_order_number: "260006",
  customer: {
    id: "cd1a4e10-2c8b-4a01-9a0d-1d2f00000001",
    code: "PBI",
    name: "PT Pembangunan Berkah Indonesia",
  },
  order_type: "trucking_material" as const,
  vehicle_type: "internal" as const,
  order_date: "2026-01-10",
  material: {
    id: "cd1a4e10-2c8b-4a01-9a0d-1d2f00000002",
    name: "Screening Item B",
  },
  plate_number: "B 9898 AKK",
  status: "ongoing" as const,
  travel_allowance_amount: "500000.00",
  additional_travel_allowance_amount: "0.00",
  primary_voucher_status: "active" as const,
  additional_voucher_status: null,
  created_at: new Date("2026-01-10T09:15:00+07:00"),
  updated_at: null,
  submitted_at: null,
  completed_at: null,
};

describe("listService", () => {
  beforeEach(() => {
    mockWorkOrdersList = [mockItem];
    mockTotalCount = 1;
  });

  it("successfully returns the list of work orders and converted date strings", async () => {
    const query = {
      page: 1,
      limit: 20,
      sort: "created_at",
      order: "desc" as const,
    };
    const response = await listService(query);
    expect(response.success).toBe(true);
    expect(response.data.length).toBe(1);
    const firstItem = response.data[0];
    if (!firstItem) {
      throw new Error("firstItem is undefined");
    }
    expect(firstItem.id).toBe(mockItem.id);
    expect(firstItem.plate_number).toBe(mockItem.plate_number);
    expect(firstItem.travel_allowance_amount).toBe(500000);
    expect(firstItem.additional_travel_allowance_amount).toBe(0);
    expect(firstItem.primary_voucher_status).toBe("active");
    expect(firstItem.created_at).toBe(mockItem.created_at.toISOString());
    expect(response.meta.total).toBe(1);
  });

  it("strips soft delete suffixes from customer.code and plate_number", async () => {
    mockWorkOrdersList = [
      {
        ...mockItem,
        customer: {
          ...mockItem.customer,
          code: "PBI_d_1712345678",
        },
        plate_number: "B 9898 AKK_d_1712345678",
      },
    ];
    const response = await listService({
      page: 1,
      limit: 20,
      sort: "created_at",
      order: "desc",
    });
    const item = response.data[0];
    expect(item?.customer.code).toBe("PBI");
    expect(item?.plate_number).toBe("B 9898 AKK");
  });
});
