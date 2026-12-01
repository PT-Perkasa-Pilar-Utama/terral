import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NotFoundError } from "@/lib/errors";
import { mockState, mockSelect } from "../voucher-print/voucher-print.test-helpers";

// Explicitly mock qrcode to ensure correct URL output and avoid contamination from other tests
mock.module("qrcode", () => ({
  default: {
    toString: mock((url: string) => {
      return Promise.resolve(`<svg data-url="${url}"></svg>`);
    }),
  },
}));

// Explicitly re-register mock module to override other tests' global mocks
mock.module("@/db/client", () => ({
  db: {
    select: mockSelect,
  },
}));

// ── dynamic imports after mocks ────────────────────────────────────────
const { additionalVoucherPrintService } = await import("./additional-voucher-print.service");

describe("additionalVoucherPrintService", () => {
  beforeEach(() => {
    mockState.reset();
    mockSelect.mockClear();
  });

  it("returns full dynamic premium HTML with SVG QR and no archive badge on active voucher", async () => {
    mockState.vouchers = [
      {
        id: "voucher-uuid-1",
        workOrderId: "work-order-uuid-1",
        type: "additional",
        amount: "150000.00",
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

    const html = await additionalVoucherPrintService("voucher-uuid-1", "http://localhost:3000");

    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("<html");
    expect(html).toContain("VOUCHER UANG JALAN TAMBAHAN");
    expect(html).toContain("Yusuf");
    expect(html).toContain("B 9898 AKK");
    expect(html).toContain("Cianjur");
    expect(html).toContain("Rp. 150,000.-");
    expect(html).toContain("<svg");
    expect(html).toContain("v1.voucher-uuid-1.nonce1.sig1");
    expect(html).toContain("Kode Voucher: VOUCHER-");
    expect(html).not.toContain('<div class="archive-badge">');
    expect(html).not.toContain("ARSIP -");
    expect(html).toContain('SCAN DAN KLIK "OK" UNTUK MENGGUNAKAN');
    expect(html).toContain("JANGAN SAMPAI HILANG");
  });

  it("renders ARSIP - SUDAH DICAIRKAN badge when additional voucher is redeemed", async () => {
    mockState.vouchers = [
      {
        id: "a1b2c3d4-e5f6-4789-abcd-ef0123456789",
        workOrderId: "work-order-uuid-1",
        type: "additional",
        amount: "150000.00",
        qrToken: "v1.add-redeemed.nonce1.sig1",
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

    const html = await additionalVoucherPrintService(
      "a1b2c3d4-e5f6-4789-abcd-ef0123456789",
      "http://localhost:3000",
    );

    expect(html).toContain('<div class="archive-badge">ARSIP - SUDAH DICAIRKAN</div>');
    expect(html).toContain("v1.add-redeemed.nonce1.sig1");
    expect(html).toContain("Kode Voucher: A1B2C3D4");
    expect(html).toContain("Yusuf");
  });

  it("renders ARSIP - TIDAK BERLAKU badge when latest additional voucher is invalidated", async () => {
    mockState.vouchers = [
      {
        id: "a1b2c3d4-e5f6-4789-abcd-ef0123456789",
        workOrderId: "work-order-uuid-1",
        type: "additional",
        amount: "150000.00",
        qrToken: "v1.add-invalidated.nonce1.sig1",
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

    const html = await additionalVoucherPrintService(
      "a1b2c3d4-e5f6-4789-abcd-ef0123456789",
      "http://localhost:3000",
    );

    expect(html).toContain('<div class="archive-badge">ARSIP - TIDAK BERLAKU</div>');
    expect(html).toContain("v1.add-invalidated.nonce1.sig1");
    expect(html).toContain("Kode Voucher: A1B2C3D4");
    expect(html).toContain("Yusuf");
  });

  it("escapes HTML special characters in DB-sourced fields", async () => {
    mockState.vouchers = [
      {
        id: "voucher-xss-1",
        workOrderId: "work-order-xss-1",
        type: "additional",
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

    const html = await additionalVoucherPrintService("voucher-xss-1", "http://localhost:3000");

    expect(html).not.toContain("<script>");
    expect(html).not.toContain("</script>");
    expect(html).toContain("Ali &lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("B 1 &quot;&lt;/td&gt;&lt;b&gt;x");
    expect(html).toContain("Cianjur &amp; &#x27;Selatan&#x27;");
  });

  it("throws NotFoundError when the voucher does not exist", async () => {
    mockState.vouchers = [];

    await expect(
      additionalVoucherPrintService("non-existent-uuid", "http://localhost:3000"),
    ).rejects.toThrow(new NotFoundError("Voucher tidak ditemukan"));
  });

  it("throws NotFoundError when querying a primary voucher type through additional print service", async () => {
    mockState.vouchers = [
      {
        id: "voucher-primary-1",
        workOrderId: "work-order-uuid-1",
        type: "primary",
        amount: "300000.00",
        qrToken: "v1.primary.sig",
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
      additionalVoucherPrintService("voucher-primary-1", "http://localhost:3000"),
    ).rejects.toThrow(new NotFoundError("Voucher tidak ditemukan"));
  });

  it("correctly resolves latest reprinted voucher row", async () => {
    mockState.vouchers = [
      {
        id: "voucher-old",
        workOrderId: "work-order-uuid-1",
        type: "additional",
        amount: "150000.00",
        qrToken: "v1.voucher-old.nonce.sig",
        status: "invalidated",
        reprintCount: 0,
        issuedAt: new Date("2026-05-20T08:00:00Z"),
      },
      {
        id: "voucher-new",
        workOrderId: "work-order-uuid-1",
        type: "additional",
        amount: "150000.00",
        qrToken: "v1.voucher-new.nonce.sig2",
        status: "active",
        reprintCount: 1,
        issuedAt: new Date("2026-05-20T09:00:00Z"),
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

    const html = await additionalVoucherPrintService("voucher-new", "http://localhost:3000");
    expect(html).toContain("voucher-new");
    expect(html).toContain("v1.voucher-new.nonce.sig2");
    expect(html).not.toContain("voucher-old");
    expect(html).not.toContain('<div class="archive-badge">');
  });

  it("throws NotFoundError when the work order does not exist", async () => {
    mockState.vouchers = [
      {
        id: "voucher-uuid-1",
        workOrderId: "work-order-missing",
        type: "additional",
        amount: "150000.00",
        qrToken: "v1.voucher.missing-wo",
        status: "active",
        reprintCount: 0,
        issuedAt: new Date("2026-05-20T08:00:00Z"),
      },
    ];
    mockState.workOrders = [];

    await expect(
      additionalVoucherPrintService("voucher-uuid-1", "http://localhost:3000"),
    ).rejects.toThrow(new NotFoundError("Surat Perintah Kerja tidak ditemukan"));
  });
});
