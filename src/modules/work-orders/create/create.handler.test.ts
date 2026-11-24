import { describe, it, expect, beforeEach } from "bun:test";
import type { CreateWorkOrderRequest } from "./create.schema";
import { mockState, resetMockState } from "./create-test.mocks";
import { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import { todayJakarta } from "@/lib/utils";

// Import handler after mock definitions
const { createHandler } = await import("./create.handler");

const MOCK_ACTOR: AuthUser = {
  id: "user-uuid-1",
  role: "fieldman_1",
  jti: "mock-jti",
};

const VALID_INPUT: CreateWorkOrderRequest = {
  order_date: todayJakarta(),
  order_type: "trucking_material",
  customer_id: "cd1a4e10-2c8b-4a01-9a0d-1d2f00000001",
  material_id: "ab1c4e10-2c8b-4a01-9a0d-1d2f00001001",
  origin_location_id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001",
  destination_location_id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002002",
  vehicle_type: "internal",
  vehicle_id: "e3a4e10f-2c8b-4a01-9a0d-1d2f00003001",
  driver_id: "f4a4e10f-2c8b-4a01-9a0d-1d2f00004001",
  delivery_note_number: "2600018",
  delivery_order_number: "260006",
  has_travel_allowance: true,
};

describe("POST /work-orders createHandler HTTP integration", () => {
  beforeEach(() => {
    resetMockState();
  });

  it("returns 201 Created and correct Success envelope on happy path", async () => {
    mockState.mockRates = [
      {
        id: "rate-1",
        originLocationId: VALID_INPUT.origin_location_id,
        destinationLocationId: VALID_INPUT.destination_location_id,
        amount: "500000.00",
        isActive: true,
      },
    ];

    const request = new NextRequest("http://localhost:3000/api/v1/work-orders", {
      method: "POST",
      body: JSON.stringify(VALID_INPUT),
      headers: {
        "x-forwarded-for": "203.0.113.42",
      },
    });

    const response = await createHandler(request, MOCK_ACTOR);
    expect(response.status).toBe(201);

    const json = await response.json();
    expect(json.success).toBe(true);
    expect(json.data.work_order_number).toBeDefined();
    expect(json.data.status).toBe("ongoing");
    expect(json.data.travel_allowance_amount).toBe(500000);
    expect(json.data.primary_voucher_id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
  });

  it("returns 400 Bad Request and ValidationError details on schema validation failure", async () => {
    const badInput = { ...VALID_INPUT, order_date: "10-01-2026" }; // wrong format

    const request = new NextRequest("http://localhost:3000/api/v1/work-orders", {
      method: "POST",
      body: JSON.stringify(badInput),
    });

    const response = await createHandler(request, MOCK_ACTOR);
    expect([400, 422]).toContain(response.status);

    const json = await response.json();
    expect(json.success).toBe(false);
    expect(["VALIDATION_ERROR", "UNPROCESSABLE_ENTITY"]).toContain(json.error.code);
    expect(json.error.details).toBeDefined();
    expect(json.error.details[0].field).toBe("order_date");
  });

  it("returns 400 Bad Request if order_date is not today in Asia/Jakarta", async () => {
    const pastDateInput = { ...VALID_INPUT, order_date: "2020-01-01" };

    const request = new NextRequest("http://localhost:3000/api/v1/work-orders", {
      method: "POST",
      body: JSON.stringify(pastDateInput),
    });

    const response = await createHandler(request, MOCK_ACTOR);
    expect([400, 422]).toContain(response.status);

    const json = await response.json();
    expect(json.success).toBe(false);
    expect(json.error.details).toBeDefined();
    expect(json.error.details[0].field).toBe("order_date");
    expect(json.error.details[0].message).toBe("Tanggal SPK harus hari ini");
  });
});
