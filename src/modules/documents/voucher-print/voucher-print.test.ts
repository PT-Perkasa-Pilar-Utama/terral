import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NotFoundError } from "@/lib/errors";
import { mockState, mockSelect } from "./voucher-print.test-helpers";

// Explicitly re-register mock module to override other tests' global mocks
mock.module("@/db/client", () => ({
  db: {
    select: mockSelect,
  },
}));

// ── dynamic imports after mocks ────────────────────────────────────────
const { voucherPrintService } = await import("./voucher-print.service");

// ── Tests ──────────────────────────────────────────────────────────────
describe("voucherPrintService", () => {
  beforeEach(() => {
    mockState.reset();
    mockSelect.mockClear();
  });

  it("returns full dynamic premium HTML with SVG QR on happy path", async () => {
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

    const html = await voucherPrintService("voucher-uuid-1", "http://localhost:3000");

    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("<html");
    expect(html).toContain("VOUCHER UANG JALAN");
    expect(html).toContain("Yusuf");
    expect(html).toContain("B 9898 AKK");
    expect(html).toContain("Cianjur");
    expect(html).toContain("Rp. 500,000.-");

    // Must contain inline QR SVG and 8-char uppercase manual voucher code
    expect(html).toContain("<svg");
    expect(html).toContain("v1.voucher-uuid-1.nonce1.sig1");
    expect(html).toContain("Kode Voucher: VOUCHER-");

    // Warning & instructions
    expect(html).toContain('SCAN DAN KLIK "OK" UNTUK MENGGUNAKAN');
    expect(html).toContain("JANGAN SAMPAI HILANG");
  });

  it("renders uppercase 8-character hex voucher code from UUID", async () => {
    mockState.vouchers = [
      {
        id: "a1b2c3d4-e5f6-4789-abcd-ef0123456789",
        workOrderId: "work-order-uuid-1",
        type: "primary",
        amount: "500000.00",
        qrToken: "v1.uuid.nonce1.sig1",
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

    const html = await voucherPrintService(
      "a1b2c3d4-e5f6-4789-abcd-ef0123456789",
      "http://localhost:3000",
    );

    expect(html).toContain("Kode Voucher: A1B2C3D4");
  });

  it("escapes HTML special characters in DB-sourced fields", async () => {
    mockState.vouchers = [
      {
        id: "voucher-xss-1",
        workOrderId: "work-order-xss-1",
        type: "primary",
        amount: "200000.00",
        qrToken: "v1.xss.token",
        status: "active",
        reprintCount: 0,
        issuedAt: new Date("2026-05-20T08:00:00Z"),
      },
    ];
    mockState.workOrders = [
      {
        id: "work-order-xss-1",
        driverId: "driver-xss",
        vehicleId: "vehicle-xss",
        destinationLocationId: "location-xss",
      },
    ];
    // Simulate malicious master-data values with HTML injection payloads
    mockState.drivers = [{ id: "driver-xss", name: "Ali <script>alert(1)</script>" }];
    mockState.vehicles = [{ id: "vehicle-xss", plateNumber: 'B 1 "</td><b>x' }];
    mockState.locations = [{ id: "location-xss", name: "Cianjur & 'Selatan'" }];

    const html = await voucherPrintService("voucher-xss-1", "http://localhost:3000");

    // Raw injection payloads must NOT appear in the output
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("</script>");

    // Escaped form must appear instead
    expect(html).toContain("Ali &lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("B 1 &quot;&lt;/td&gt;&lt;b&gt;x");
    expect(html).toContain("Cianjur &amp; &#x27;Selatan&#x27;");
  });

  it("correctly resolves latest reprinted voucher row", async () => {
    mockState.vouchers = [
      {
        id: "voucher-uuid-1",
        workOrderId: "work-order-uuid-1",
        type: "primary",
        amount: "500000.00",
        qrToken: "v1.voucher-uuid-1.nonce1.sig1",
        status: "invalidated",
        reprintCount: 0,
        issuedAt: new Date("2026-05-20T08:00:00Z"),
      },
      {
        id: "voucher-uuid-reprinted",
        workOrderId: "work-order-uuid-1",
        type: "primary",
        amount: "500000.00",
        qrToken: "v1.voucher-uuid-reprinted.nonce2.sig2",
        status: "active",
        reprintCount: 1,
        issuedAt: new Date("2026-05-20T08:05:00Z"),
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

    const html = await voucherPrintService("voucher-uuid-1", "http://localhost:3000");

    // Must use the reprinted voucher ID and reprinted QR token in the SVG link
    expect(html).toContain("voucher-uuid-reprinted");
    expect(html).toContain("v1.voucher-uuid-reprinted.nonce2.sig2");
  });

  it("throws NotFoundError when the voucher does not exist", async () => {
    mockState.vouchers = []; // Not found

    await expect(voucherPrintService("non-existent-uuid", "http://localhost:3000")).rejects.toThrow(
      new NotFoundError("Voucher tidak ditemukan"),
    );
  });

  it("throws NotFoundError when querying an additional voucher type through primary print service", async () => {
    mockState.vouchers = [
      {
        id: "voucher-additional-1",
        workOrderId: "work-order-uuid-1",
        type: "additional",
        amount: "300000.00",
        qrToken: "v1.additional.sig",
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

    await expect(
      voucherPrintService("voucher-additional-1", "http://localhost:3000"),
    ).rejects.toThrow(new NotFoundError("Voucher tidak ditemukan"));
  });

  it("throws NotFoundError when the work order does not exist", async () => {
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
    mockState.workOrders = []; // Work order missing

    await expect(voucherPrintService("voucher-uuid-1", "http://localhost:3000")).rejects.toThrow(
      new NotFoundError("Surat Perintah Kerja tidak ditemukan"),
    );
  });
});
