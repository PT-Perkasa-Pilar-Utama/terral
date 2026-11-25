import { describe, it, expect, mock, beforeEach } from "bun:test";
import { NextRequest } from "next/server";
import { listService } from "./list.service";
import { listHandler } from "./list.handler";
import { workOrderListQuerySchema } from "./list.schema";
import type {
  FindWorkOrdersParams,
  WorkOrderSearchResultRow,
} from "../work-orders-repository-impl/work-order-list.queries";

let mockRows: WorkOrderSearchResultRow[] = [];
let mockCount = 0;
const mockFindWorkOrders = mock((_params: FindWorkOrdersParams) => Promise.resolve(mockRows));
const mockCountWorkOrders = mock(
  (_params: Omit<FindWorkOrdersParams, "page" | "limit" | "sort" | "order">) =>
    Promise.resolve(mockCount),
);

mock.module("../work-orders.repository", () => ({
  findWorkOrders: mockFindWorkOrders,
  countWorkOrders: mockCountWorkOrders,
}));

function makeMockRow(overrides: Partial<WorkOrderSearchResultRow> = {}): WorkOrderSearchResultRow {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    work_order_number: "260110-0017",
    display_number: "TM.INT.260110-0017",
    delivery_note_number: "2600018",
    delivery_order_number: "260006",
    customer: {
      id: "22222222-2222-4222-8222-222222222222",
      code: "PBI",
      name: "PT Pembangunan Berkah Indonesia",
    },
    driver: { id: "33333333-3333-4333-8333-333333333333", name: "Budi Santoso" },
    destination_location: { id: "44444444-4444-4444-8444-444444444444", name: "Cianjur" },
    vehicle_type: "internal",
    order_date: "2026-01-10",
    order_date_set_at: new Date(),
    material: null,
    plate_number: "B 9898 AKK",
    status: "ongoing",
    travel_allowance_amount: "500000.00",
    additional_travel_allowance_amount: "0",
    primary_voucher_status: "active",
    additional_voucher_status: null,
    primary_voucher_id: null,
    additional_voucher_id: null,
    created_at: new Date(),
    updated_at: null,
    submitted_at: null,
    completed_at: null,
    ...overrides,
  };
}

describe("listService", () => {
  beforeEach(() => {
    mockRows = [];
    mockCount = 0;
    mockFindWorkOrders.mockClear();
    mockCountWorkOrders.mockClear();
  });

  it("should return empty list when no work orders exist", async () => {
    const response = await listService({ page: 1, limit: 20, order: "desc" });
    expect(response.success).toBe(true);
    expect(response.data).toEqual([]);
    expect(response.meta).toEqual({ page: 1, limit: 20, total: 0 });
  });

  it("should return mapped work order items with all required fields including driver and destination_location", async () => {
    mockRows = [
      makeMockRow({
        customer: {
          id: "22222222-2222-4222-8222-222222222222",
          code: "PBI_d_12345",
          name: "PT Pembangunan Berkah Indonesia",
        },
        driver: { id: "33333333-3333-4333-8333-333333333333", name: "Budi Santoso_d_abcde" },
        destination_location: {
          id: "44444444-4444-4444-8444-444444444444",
          name: "Cianjur_d_fghij",
        },
        material: { id: "55555555-5555-4555-8555-555555555555", name: "Screening Item B" },
        plate_number: "B 9898 AKK_d_1111",
        primary_voucher_id: "66666666-6666-4666-8666-666666666666",
      }),
    ];
    mockCount = 1;

    const response = await listService({ page: 1, limit: 20, order: "desc" });
    expect(response.success).toBe(true);
    expect(response.data).toHaveLength(1);
    const item = response.data[0];
    if (!item) throw new Error("Expected item to be defined");
    expect(item.id).toBe("11111111-1111-4111-8111-111111111111");
    expect(item.work_order_number).toBe("260110-0017");
    expect(item.display_number).toBe("TM.INT.260110-0017");
    expect(item.customer.code).toBe("PBI");
    expect(item.driver.name).toBe("Budi Santoso");
    expect(item.destination_location.name).toBe("Cianjur");
    expect(item.plate_number).toBe("B 9898 AKK");
    expect(item.travel_allowance_amount).toBe(500000);
    expect("order_type" in item).toBe(false);
  });

  it("should format order_date to combine date and timeSource from order_date_set_at", async () => {
    const timeSource = new Date(2026, 0, 10, 14, 30, 45);
    mockCount = 1;
    mockRows = [
      makeMockRow({
        work_order_number: "260110-0099",
        display_number: null,
        delivery_note_number: "2600099",
        delivery_order_number: null,
        plate_number: "B 1234 CD",
        travel_allowance_amount: "0",
        primary_voucher_status: null,
        created_at: new Date(2026, 0, 10, 8, 0, 0),
        order_date: "2026-01-10",
        order_date_set_at: timeSource,
      }),
    ];

    const response = await listService({ page: 1, limit: 20, order: "desc" });
    const item = response.data[0];
    if (!item) throw new Error("Expected item to be defined");
    const resultDate = new Date(item.order_date);
    expect(resultDate.getHours()).toBe(timeSource.getHours());
    expect(resultDate.getMinutes()).toBe(timeSource.getMinutes());
  });

  describe("Sorting Whitelist and Validation", () => {
    it("accepts whitelisted sort columns", () => {
      const allowed = ["work_order_number", "order_date", "submitted_at", "completed_at"] as const;
      for (const col of allowed) {
        const parsed = workOrderListQuerySchema.safeParse({ sort: col, order: "asc" });
        expect(parsed.success).toBe(true);
        if (parsed.success) {
          expect(parsed.data.sort).toBe(col);
          expect(parsed.data.order).toBe("asc");
        }
      }
    });

    it("rejects non-whitelisted sort columns", () => {
      const disallowed = ["display_number", "customer_name", "driver_name", "created_at", "status"];
      for (const col of disallowed) {
        expect(workOrderListQuerySchema.safeParse({ sort: col }).success).toBe(false);
      }
    });

    it("executes listService with whitelisted sort and order options", async () => {
      mockRows = [makeMockRow()];
      mockCount = 1;

      const response = await listService({
        page: 1,
        limit: 10,
        sort: "work_order_number",
        order: "asc",
        status: "ongoing",
      });
      expect(response.success).toBe(true);
      expect(response.data.length).toBe(1);
    });
  });

  describe("Column-Scoped Search (BE-CR-23)", () => {
    it("accepts whitelisted searchColumns and rejects unknown keys", () => {
      const valid = workOrderListQuerySchema.safeParse({
        status: "ongoing",
        q: "budi",
        searchColumns: ["customer_name", "driver_name", "destination_location"],
      });
      expect(valid.success).toBe(true);
      if (valid.success) {
        expect(valid.data.searchColumns).toEqual([
          "customer_name",
          "driver_name",
          "destination_location",
        ]);
      }

      expect(
        workOrderListQuerySchema.safeParse({ searchColumns: ["customer_name", "invalid_field"] })
          .success,
      ).toBe(false);
    });

    it("parses repeated searchColumns in handler, forwards to repository, and rejects invalid keys", async () => {
      const req = new NextRequest(
        "http://localhost/api/v1/work-orders?status=ongoing&q=budi&searchColumns=driver_name&searchColumns=plate_number",
      );
      const res = await listHandler(req);
      expect(res.status).toBe(200);
      expect(mockFindWorkOrders).toHaveBeenCalledWith(
        expect.objectContaining({
          status: "ongoing",
          q: "budi",
          searchColumns: ["driver_name", "plate_number"],
        }),
      );
      expect(mockCountWorkOrders).toHaveBeenCalledWith(
        expect.objectContaining({
          status: "ongoing",
          q: "budi",
          searchColumns: ["driver_name", "plate_number"],
        }),
      );

      const invalidRes = await listHandler(
        new NextRequest(
          "http://localhost/api/v1/work-orders?status=ongoing&q=budi&searchColumns=bad",
        ),
      );
      expect(invalidRes.status).toBe(400);
    });
  });

  describe("Completion-Date Filters (BE-CR-24)", () => {
    const rangeFilters = {
      submitted_from: "2026-04-01",
      submitted_to: "2026-04-15",
      completed_from: "2026-04-10",
      completed_to: "2026-04-30",
    };

    it("accepts valid YYYY-MM-DD values and rejects invalid formats", () => {
      const parsed = workOrderListQuerySchema.safeParse({ status: "done", ...rangeFilters });
      expect(parsed.success).toBe(true);
      if (parsed.success) expect(parsed.data).toMatchObject(rangeFilters);

      for (const bad of [
        { submitted_from: "2026/04/01" },
        { submitted_to: "15-04-2026" },
        { completed_from: "2026-4-1" },
        { completed_to: "2026-04-30T23:59:59.999Z" },
      ]) {
        expect(workOrderListQuerySchema.safeParse(bad).success).toBe(false);
      }
    });

    it("forwards completion-date filters to both findWorkOrders and countWorkOrders", async () => {
      const query = { page: 1, limit: 20, status: "done" as const, ...rangeFilters };
      await listService(query);
      expect(mockFindWorkOrders).toHaveBeenCalledTimes(1);
      expect(mockCountWorkOrders).toHaveBeenCalledTimes(1);
      expect(mockFindWorkOrders.mock.calls[0]?.[0]).toEqual(query);
      expect(mockCountWorkOrders.mock.calls[0]?.[0]).toEqual(query);
    });

    it("parses completion-date query params in listHandler and returns 400 on invalid format", async () => {
      const okRes = await listHandler(
        new NextRequest(
          "http://localhost/api/v1/work-orders?status=ready_to_process&submitted_from=2026-04-01&submitted_to=2026-04-15&completed_from=2026-04-10&completed_to=2026-04-30",
        ),
      );
      expect(okRes.status).toBe(200);
      expect(mockFindWorkOrders.mock.calls[0]?.[0]).toMatchObject({
        status: "ready_to_process",
        ...rangeFilters,
      });

      const badRes = await listHandler(
        new NextRequest(
          "http://localhost/api/v1/work-orders?status=done&completed_from=invalid-date",
        ),
      );
      expect(badRes.status).toBe(400);
      expect((await badRes.json()).error.code).toBe("VALIDATION_ERROR");
      expect(mockFindWorkOrders).toHaveBeenCalledTimes(1);
    });
  });
});
