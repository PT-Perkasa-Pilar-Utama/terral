import { describe, it, expect, beforeEach, mock } from "bun:test";
import { PageSizes, PDFDocument } from "pdf-lib";
import { NextRequest } from "next/server";
import { NotFoundError } from "@/lib/errors";
import { mockState, mockSelect } from "../voucher-print/voucher-print.test-helpers";

const MINIMAL_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

const mockQrToBuffer = mock((_url: string) => {
  return Promise.resolve(Buffer.from(MINIMAL_PNG_BASE64, "base64"));
});

mock.module("qrcode", () => ({
  default: {
    toString: mock((url: string) => Promise.resolve(`<svg data-url="${url}"></svg>`)),
    toBuffer: mockQrToBuffer,
  },
}));

mock.module("@/db/client", () => ({
  db: {
    select: mockSelect,
  },
}));

const { voucherPdfService } = await import("./voucher-pdf.service");
const { voucherPdfHandler } = await import("./voucher-pdf.handler");

describe("voucherPdfService", () => {
  beforeEach(() => {
    mockState.reset();
    mockSelect.mockClear();
    mockQrToBuffer.mockClear();
  });

  it("generates A5 Landscape PDF with PNG QR for primary voucher", async () => {
    mockState.vouchers = [
      {
        id: "a1b2c3d4-e5f6-4789-abcd-ef0123456789",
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
        workOrderNumber: "260520-0011",
        orderDate: "2026-05-20",
        driverId: "driver-1",
        vehicleId: "vehicle-1",
        destinationLocationId: "location-1",
      },
    ];
    mockState.drivers = [{ id: "driver-1", name: "Yusuf" }];
    mockState.vehicles = [{ id: "vehicle-1", plateNumber: "B 9898 AKK" }];
    mockState.locations = [{ id: "location-1", name: "Cianjur" }];

    const result = await voucherPdfService(
      "a1b2c3d4-e5f6-4789-abcd-ef0123456789",
      "http://localhost:3000",
    );

    expect(result.filename).toBe("Voucher-260520-0011-2026-05-20.pdf");
    expect(mockQrToBuffer).toHaveBeenCalledWith(
      "http://localhost:3000/api/v1/documents/vouchers/a1b2c3d4-e5f6-4789-abcd-ef0123456789/redeem?t=v1.voucher-uuid-1.nonce1.sig1",
      { type: "png", margin: 1, width: 220 },
    );

    const loaded = await PDFDocument.load(result.bytes);
    expect(loaded.getPageCount()).toBe(1);
    const [height, width] = PageSizes.A5;
    expect(loaded.getPage(0).getSize()).toEqual({ width, height });
  });

  it("supports additional voucher and resolves latest reprinted voucher row", async () => {
    mockState.vouchers = [
      {
        id: "voucher-add-old",
        workOrderId: "work-order-uuid-2",
        type: "additional",
        amount: "150000.00",
        qrToken: "v1.old.sig",
        status: "invalidated",
        reprintCount: 0,
        issuedAt: new Date("2026-05-20T08:00:00Z"),
      },
      {
        id: "voucher-add-latest",
        workOrderId: "work-order-uuid-2",
        type: "additional",
        amount: "150000.00",
        qrToken: "v1.latest.sig",
        status: "redeemed",
        reprintCount: 1,
        issuedAt: new Date("2026-05-20T09:00:00Z"),
      },
    ];
    mockState.workOrders = [
      {
        id: "work-order-uuid-2",
        workOrderNumber: "260520-0012",
        orderDate: "2026-05-20",
        driverId: "driver-1",
        vehicleId: "vehicle-1",
        destinationLocationId: "location-1",
      },
    ];
    mockState.drivers = [{ id: "driver-1", name: "Yusuf" }];
    mockState.vehicles = [{ id: "vehicle-1", plateNumber: "B 9898 AKK" }];
    mockState.locations = [{ id: "location-1", name: "Cianjur" }];

    const result = await voucherPdfService("voucher-add-old", "http://localhost:3000");

    expect(result.filename).toBe("Voucher-260520-0012-2026-05-20.pdf");
    expect(mockQrToBuffer).toHaveBeenCalledWith(
      "http://localhost:3000/api/v1/documents/vouchers/voucher-add-latest/redeem?t=v1.latest.sig",
      { type: "png", margin: 1, width: 220 },
    );
  });

  it("throws NotFoundError when voucher does not exist", async () => {
    mockState.vouchers = [];

    await expect(voucherPdfService("missing-voucher", "http://localhost:3000")).rejects.toThrow(
      new NotFoundError("Voucher tidak ditemukan"),
    );
  });

  it("throws NotFoundError when linked work order does not exist", async () => {
    mockState.vouchers = [
      {
        id: "voucher-uuid-1",
        workOrderId: "missing-wo",
        type: "primary",
        amount: "500000.00",
        qrToken: "v1.sig",
        status: "active",
        reprintCount: 0,
        issuedAt: new Date("2026-05-20T08:00:00Z"),
      },
    ];
    mockState.workOrders = [];

    await expect(voucherPdfService("voucher-uuid-1", "http://localhost:3000")).rejects.toThrow(
      new NotFoundError("Surat Perintah Kerja tidak ditemukan"),
    );
  });
});

describe("voucherPdfHandler HTTP integration", () => {
  beforeEach(() => {
    mockState.reset();
    mockSelect.mockClear();
    mockQrToBuffer.mockClear();
  });

  it("returns 200 application/pdf with Content-Disposition attachment header", async () => {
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
        workOrderNumber: "260520-0011",
        orderDate: "2026-05-20",
        driverId: "driver-1",
        vehicleId: "vehicle-1",
        destinationLocationId: "location-1",
      },
    ];
    mockState.drivers = [{ id: "driver-1", name: "Yusuf" }];
    mockState.vehicles = [{ id: "vehicle-1", plateNumber: "B 9898 AKK" }];
    mockState.locations = [{ id: "location-1", name: "Cianjur" }];

    const req = new NextRequest("http://localhost/api/v1/documents/vouchers/voucher-uuid-1/pdf");
    const response = await voucherPdfHandler(
      req,
      {},
      { params: Promise.resolve({ id: "voucher-uuid-1" }) },
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/pdf");
    expect(response.headers.get("content-disposition")).toBe(
      'attachment; filename="Voucher-260520-0011-2026-05-20.pdf"',
    );

    const bytes = new Uint8Array(await response.arrayBuffer());
    expect(Buffer.from(bytes.slice(0, 5)).toString("ascii")).toBe("%PDF-");
  });

  it("returns 404 JSON envelope when voucher is missing", async () => {
    mockState.vouchers = [];

    const req = new NextRequest("http://localhost/api/v1/documents/vouchers/missing/pdf");
    const response = await voucherPdfHandler(
      req,
      {},
      { params: Promise.resolve({ id: "missing" }) },
    );

    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toContain("application/json");
    const body: { success: boolean; error: { message: string } } = await response.json();
    expect(body.success).toBe(false);
    expect(body.error.message).toBe("Voucher tidak ditemukan");
  });

  it("returns 422 JSON envelope when id param is missing", async () => {
    const req = new NextRequest("http://localhost/api/v1/documents/vouchers/pdf");
    const response = await voucherPdfHandler(req, {}, { params: Promise.resolve({}) });

    expect(response.status).toBe(422);
    const body: { success: boolean; error: { code: string } } = await response.json();
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("MISSING_ID");
  });
});
