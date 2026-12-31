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

  it("returns full dynamic premium HTML with SVG QR and no archive badge on active voucher", async () => {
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
    expect(html).toContain("size: A5 landscape;");
    expect(html).toContain("VOUCHER UANG JALAN");
    expect(html).toContain("Yusuf");
    expect(html).toContain("B 9898 AKK");
    expect(html).toContain("Cianjur");
    expect(html).toContain("Rp. 500,000.-");
    expect(html).toContain("<svg");
    expect(html).toContain("v1.voucher-uuid-1.nonce1.sig1");
    expect(html).toContain("Kode Voucher: VOUCHER-");
    expect(html).not.toContain('<div class="archive-badge">');
    expect(html).not.toContain("ARSIP -");
    expect(html).toContain('SCAN DAN KLIK "OK" UNTUK MENGGUNAKAN');
    expect(html).toContain("JANGAN SAMPAI HILANG");
  });

  it("renders ARSIP - SUDAH DICAIRKAN badge when voucher status is redeemed", async () => {
    mockState.vouchers = [
      {
        id: "a1b2c3d4-e5f6-4789-abcd-ef0123456789",
        workOrderId: "work-order-uuid-1",
        type: "primary",
        amount: "500000.00",
        qrToken: "v1.redeemed.nonce1.sig1",
        status: "redeemed",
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

    expect(html).toContain('<div class="archive-badge">ARSIP - SUDAH DICAIRKAN</div>');
    expect(html).toContain("v1.redeemed.nonce1.sig1");
    expect(html).toContain("Kode Voucher: A1B2C3D4");
    expect(html).toContain("Yusuf");
  });

  it("renders ARSIP - TIDAK BERLAKU badge when latest voucher status is invalidated", async () => {
    mockState.vouchers = [
      {
        id: "a1b2c3d4-e5f6-4789-abcd-ef0123456789",
        workOrderId: "work-order-uuid-1",
        type: "primary",
        amount: "500000.00",
        qrToken: "v1.invalidated.nonce1.sig1",
        status: "invalidated",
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

    expect(html).toContain('<div class="archive-badge">ARSIP - TIDAK BERLAKU</div>');
    expect(html).toContain("v1.invalidated.nonce1.sig1");
    expect(html).toContain("Kode Voucher: A1B2C3D4");
    expect(html).toContain("Yusuf");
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
    mockState.drivers = [{ id: "driver-xss", name: "Ali <script>alert(1)</script>" }];
    mockState.vehicles = [{ id: "vehicle-xss", plateNumber: 'B 1 "</td><b>x' }];
    mockState.locations = [{ id: "location-xss", name: "Cianjur & 'Selatan'" }];

    const html = await voucherPrintService("voucher-xss-1", "http://localhost:3000");

    expect(html).not.toContain("<script>");
    expect(html).not.toContain("</script>");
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

    expect(html).toContain("voucher-uuid-reprinted");
    expect(html).toContain("v1.voucher-uuid-reprinted.nonce2.sig2");
    expect(html).not.toContain('<div class="archive-badge">');
  });

  it("throws NotFoundError when the voucher does not exist", async () => {
    mockState.vouchers = [];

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
    mockState.workOrders = [];

    await expect(voucherPrintService("voucher-uuid-1", "http://localhost:3000")).rejects.toThrow(
      new NotFoundError("Surat Perintah Kerja tidak ditemukan"),
    );
  });
});
