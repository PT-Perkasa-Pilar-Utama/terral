import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NextRequest } from "next/server";
import { mockState, mockSelect } from "./voucher-print.test-helpers";

// Explicitly re-register mock module to override other tests' global mocks
mock.module("@/db/client", () => ({
  db: {
    select: mockSelect,
  },
}));

// ── dynamic imports after mocks ────────────────────────────────────────
const { voucherPrintHandler } = await import("./voucher-print.handler");

describe("voucherPrintHandler HTTP integration", () => {
  beforeEach(() => {
    mockState.reset();
    mockSelect.mockClear();
  });

  it("returns 200 OK and raw text/html on happy path", async () => {
    mockState.vouchers = [
      {
        id: "voucher-uuid-1",
        workOrderId: "work-order-uuid-1",
        type: "primary",
        amount: "500000.00",
        qrToken: "v1.voucher-uuid-1.nonce1.sig1",
        status: "active",
        reprintCount: 0,
        issuedAt: new Date("2026-05-20T08:00:00Z"),
      },
    ];
    mockState.workOrders = [
      {
        id: "work-order-uuid-1",
        driverId: "driver-1",
        vehicleId: "vehicle-1",
        destinationLocationId: "location-1",
      },
    ];
    mockState.drivers = [{ id: "driver-1", name: "Yusuf" }];
    mockState.vehicles = [{ id: "vehicle-1", plateNumber: "B 9898 AKK" }];
    mockState.locations = [{ id: "location-1", name: "Cianjur" }];

    const req = new NextRequest("http://localhost/api/v1/documents/vouchers/voucher-uuid-1");
    const ctx = {
      params: Promise.resolve({ id: "voucher-uuid-1" }),
    };

    const response = await voucherPrintHandler(req, {}, ctx);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");

    const text = await response.text();
    expect(text).toContain("<!DOCTYPE html>");
    expect(text).toContain("VOUCHER UANG JALAN");
  });

  it("returns JSON error envelope on failure", async () => {
    mockState.vouchers = []; // Not found

    const req = new NextRequest("http://localhost/api/v1/documents/vouchers/invalid-uuid");
    const ctx = {
      params: Promise.resolve({ id: "invalid-uuid" }),
    };

    const response = await voucherPrintHandler(req, {}, ctx);
    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toContain("application/json");

    const body: { success: boolean; error: { message: string } } = await response.json();
    expect(body.success).toBe(false);
    expect(body.error.message).toBe("Voucher tidak ditemukan");
  });

  it("returns 422 UNPROCESSABLE_ENTITY if id is missing in RouteContext", async () => {
    const req = new NextRequest("http://localhost/api/v1/documents/vouchers");
    const ctx = {
      params: Promise.resolve({}),
    };

    const response = await voucherPrintHandler(req, {}, ctx);
    expect(response.status).toBe(422);

    const body: { success: boolean; error: { code: string } } = await response.json();
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("MISSING_ID");
  });
});
