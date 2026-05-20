/* eslint-disable unicorn/no-thenable */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NotFoundError } from "@/lib/errors";
import { NextRequest } from "next/server";

// ── mock qrcode ────────────────────────────────────────────────────────
mock.module("qrcode", () => ({
  default: {
    toString: mock((url: string) => {
      return Promise.resolve(`<svg data-url="${url}"></svg>`);
    }),
  },
}));

// ── mock db/client ─────────────────────────────────────────────────────
function createDrizzleMock(resolveValue: unknown) {
  const chain = {
    from: () => chain,
    innerJoin: () => chain,
    leftJoin: () => chain,
    where: () => chain,
    orderBy: () => chain,
    limit: () => chain,
    then: (resolve: (val: unknown) => void, reject?: (err: unknown) => void) => {
      return Promise.resolve(resolveValue).then(resolve, reject);
    },
  };
  return chain;
}

let mockVoucherResult: any[] = [];
let mockLatestVoucherResult: any[] = [];
let mockWoResult: any[] = [];
let limitCallCount = 0;

const mockSelect = mock(() => {
  limitCallCount++;
  if (limitCallCount === 1) {
    return createDrizzleMock(mockVoucherResult);
  }
  if (limitCallCount === 2) {
    return createDrizzleMock(mockLatestVoucherResult);
  }
  return createDrizzleMock(mockWoResult);
});

mock.module("@/db/client", () => ({
  db: {
    select: mockSelect,
  },
}));

// Now safely import the service and handler dynamically AFTER mocks are registered
const { voucherPrintService } = await import("./voucher-print.service");
const { voucherPrintHandler } = await import("./voucher-print.handler");

// ── Sample Test Data ───────────────────────────────────────────────────
const MOCK_VOUCHER_ROW = {
  id: "voucher-uuid-1",
  workOrderId: "work-order-uuid-1",
  type: "primary",
  amount: "500000.00",
  qrToken: "v1.voucher-uuid-1.nonce1.sig1",
  status: "active",
};

const MOCK_LATEST_VOUCHER_ROW = {
  id: "voucher-uuid-reprinted",
  amount: "500000.00",
  qrToken: "v1.voucher-uuid-reprinted.nonce2.sig2",
  status: "active",
};

const MOCK_WO_ROW = {
  driverName: "Yusuf",
  vehiclePlate: "B 9898 AKK",
  destinationName: "Cianjur",
};

// ── Tests ──────────────────────────────────────────────────────────────
describe("voucherPrintService", () => {
  beforeEach(() => {
    mockSelect.mockClear();
    mockVoucherResult = [];
    mockLatestVoucherResult = [];
    mockWoResult = [];
    limitCallCount = 0;
  });

  it("returns full dynamic premium HTML with SVG QR on happy path", async () => {
    mockVoucherResult = [MOCK_VOUCHER_ROW];
    mockLatestVoucherResult = [MOCK_VOUCHER_ROW]; // no reprint
    mockWoResult = [MOCK_WO_ROW];

    const html = await voucherPrintService("voucher-uuid-1", "http://localhost:3000");

    // Must be a complete HTML document
    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("<html");
    expect(html).toContain("VOUCHER UANG JALAN");
    expect(html).toContain("Yusuf");
    expect(html).toContain("B 9898 AKK");
    expect(html).toContain("Cianjur");
    expect(html).toContain("Rp. 500.000.-");

    // Must contain inline QR SVG
    expect(html).toContain("<svg");
    expect(html).toContain("v1.voucher-uuid-1.nonce1.sig1");

    // Warning & instructions
    expect(html).toContain('SCAN DAN KLIK "OK" UNTUK MENGGUNAKAN');
    expect(html).toContain("JANGAN SAMPAI HILANG");
  });

  it("correctly resolves latest reprinted voucher row", async () => {
    mockVoucherResult = [MOCK_VOUCHER_ROW];
    mockLatestVoucherResult = [MOCK_LATEST_VOUCHER_ROW]; // has reprint
    mockWoResult = [MOCK_WO_ROW];

    const html = await voucherPrintService("voucher-uuid-1", "http://localhost:3000");

    // Must use the reprinted voucher ID and reprinted QR token in the SVG link!
    expect(html).toContain("voucher-uuid-reprinted");
    expect(html).toContain("v1.voucher-uuid-reprinted.nonce2.sig2");
  });

  it("throws NotFoundError when the voucher does not exist", async () => {
    mockVoucherResult = []; // Not found

    await expect(voucherPrintService("non-existent-uuid", "http://localhost:3000")).rejects.toThrow(
      new NotFoundError("Voucher tidak ditemukan"),
    );
  });

  it("throws NotFoundError when the work order does not exist", async () => {
    mockVoucherResult = [MOCK_VOUCHER_ROW];
    mockLatestVoucherResult = [MOCK_VOUCHER_ROW];
    mockWoResult = []; // Work order missing

    await expect(voucherPrintService("voucher-uuid-1", "http://localhost:3000")).rejects.toThrow(
      new NotFoundError("Surat Perintah Kerja tidak ditemukan"),
    );
  });
});

describe("voucherPrintHandler HTTP integration", () => {
  beforeEach(() => {
    mockSelect.mockClear();
    mockVoucherResult = [];
    mockLatestVoucherResult = [];
    mockWoResult = [];
    limitCallCount = 0;
  });

  it("returns 200 OK and raw text/html on happy path", async () => {
    mockVoucherResult = [MOCK_VOUCHER_ROW];
    mockLatestVoucherResult = [MOCK_VOUCHER_ROW];
    mockWoResult = [MOCK_WO_ROW];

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
    mockVoucherResult = []; // Not found

    const req = new NextRequest("http://localhost/api/v1/documents/vouchers/invalid-uuid");
    const ctx = {
      params: Promise.resolve({ id: "invalid-uuid" }),
    };

    const response = await voucherPrintHandler(req, {}, ctx);
    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toContain("application/json");

    const body = await response.json();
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

    const body = await response.json();
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("MISSING_ID");
  });
});
