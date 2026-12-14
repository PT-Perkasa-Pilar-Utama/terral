/* eslint-disable unicorn/no-thenable */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import { PDFDocument } from "pdf-lib";
import { NextRequest } from "next/server";
import { readFirstPageText } from "./work-order-pdf-content.test-helper";
import { NotFoundError } from "@/lib/errors";
import type { WorkOrderPrintRow } from "../documents.repository";
import { redisMock, resetRedisMock } from "@/test-utils/redis-mock";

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

let mockDetailRow: WorkOrderPrintRow | null = null;
let mockVoucherRow: Record<string, unknown> | null = null;
let mockUserRow: Record<string, unknown> | null = null;

const mockSelect = mock((arg?: unknown) => {
  if (arg && typeof arg === "object" && "username" in arg) {
    return createDrizzleMock(mockUserRow ? [mockUserRow] : []);
  }
  if (arg && typeof arg === "object" && "qrToken" in arg) {
    return createDrizzleMock(mockVoucherRow ? [mockVoucherRow] : []);
  }
  return createDrizzleMock(mockDetailRow ? [mockDetailRow] : []);
});

let mockRedisSetnxVal = 1;
const mockRedisSetnx = redisMock.setnx;

function applyRedisMocks(): void {
  mockRedisSetnx.mockImplementation(() => {
    if (mockRedisSetnxVal === -1) {
      return Promise.reject(new Error("Redis connection failure"));
    }
    return Promise.resolve(mockRedisSetnxVal);
  });
}
applyRedisMocks();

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

const { workOrderPdfService } = await import("./work-order-pdf.service");
const { workOrderPdfHandler } = await import("./work-order-pdf.handler");

const MOCK_DB_ROW: WorkOrderPrintRow = {
  id: "work-order-uuid-1",
  workOrderNumber: "260110-0017",
  displayNumber: "TM.INT.260110-0017",
  status: "done",
  orderDate: "2026-01-10",
  orderType: "trucking_material",
  deliveryNoteNumber: "2600018",
  deliveryOrderNumber: "260006",
  vehicleType: "internal",
  hasTravelAllowance: true,
  travelAllowanceAmount: "500000.00",
  customer: {
    id: "customer-uuid",
    inisial: "PBI",
    name: "PT Pembangunan Berkah Indonesia",
  },
  material: {
    id: "material-uuid",
    code: "SCR-B",
    name: "Screening Item B",
  },
  originLocation: { id: "loc-origin-uuid", name: "Ciamis" },
  destinationLocation: { id: "loc-dest-uuid", name: "Cianjur" },
  vehicle: { id: "vehicle-uuid", plateNumber: "B 9898 AKK" },
  driver: { id: "driver-uuid", name: "Yusuf" },
  additionalVoucher: null,
};

const MOCK_VOUCHER_ROW = {
  id: "a1b2c3d4-e5f6-4789-abcd-ef0123456789",
  workOrderId: "work-order-uuid-1",
  type: "primary",
  amount: "500000.00",
  qrToken: "v1.voucher-uuid-1.sig1",
  status: "active",
  issuedAt: new Date("2026-01-10T08:00:00Z"),
  reprintCount: 0,
};

describe("workOrderPdfService", () => {
  beforeEach(() => {
    mockDetailRow = null;
    mockVoucherRow = null;
    mockUserRow = null;
    mockRedisSetnxVal = 1;
    mockQrToBuffer.mockClear();
    resetRedisMock();
    applyRedisMocks();
  });

  it("generates 2-page A5 Portrait PDF using raw workOrderNumber when no travel allowance", async () => {
    mockDetailRow = { ...MOCK_DB_ROW, hasTravelAllowance: false };

    const result = await workOrderPdfService("work-order-uuid-1", "http://localhost:3000", {
      name: "Fieldman A",
      username: "fieldman_a",
    });

    expect(result.filename).toBe("SPK-260110-0017-2026-01-10.pdf");
    expect(result.filename).not.toContain("TM.INT");

    const loaded = await PDFDocument.load(result.bytes);
    expect(loaded.getPageCount()).toBe(2);
    expect(loaded.getTitle()).toBe("SPK - 260110-0017");
    const firstPageSize = loaded.getPage(0).getSize();
    expect(firstPageSize.width).toBeLessThan(firstPageSize.height);
  });

  it("renders only the customer name in the Pelanggan row", async () => {
    mockDetailRow = { ...MOCK_DB_ROW, hasTravelAllowance: false };

    const result = await workOrderPdfService("work-order-uuid-1", "http://localhost:3000");
    const text = readFirstPageText(await PDFDocument.load(result.bytes));

    expect(text).toContain("PT Pembangunan Berkah Indonesia");
    expect(text).not.toContain("PBI");
  });

  it("appends A5 Landscape voucher page on first print when hasTravelAllowance is true", async () => {
    mockDetailRow = MOCK_DB_ROW;
    mockVoucherRow = MOCK_VOUCHER_ROW;
    mockRedisSetnxVal = 1;

    const result = await workOrderPdfService("work-order-uuid-1", "http://localhost:3000");

    const loaded = await PDFDocument.load(result.bytes);
    expect(loaded.getPageCount()).toBe(3);
    const voucherPageSize = loaded.getPage(2).getSize();
    expect(voucherPageSize.width).toBeGreaterThan(voucherPageSize.height);
    expect(mockQrToBuffer).toHaveBeenCalledTimes(1);
    expect(mockRedisSetnx).toHaveBeenCalled();
  });

  it("omits voucher page on subsequent downloads when Redis setnx returns 0", async () => {
    mockDetailRow = MOCK_DB_ROW;
    mockVoucherRow = MOCK_VOUCHER_ROW;
    mockRedisSetnxVal = 0;

    const result = await workOrderPdfService("work-order-uuid-1", "http://localhost:3000");

    const loaded = await PDFDocument.load(result.bytes);
    expect(loaded.getPageCount()).toBe(2);
    expect(mockQrToBuffer).not.toHaveBeenCalled();
  });

  it("falls back to including voucher page if Redis fails", async () => {
    mockDetailRow = MOCK_DB_ROW;
    mockVoucherRow = MOCK_VOUCHER_ROW;
    mockRedisSetnxVal = -1;

    const result = await workOrderPdfService("work-order-uuid-1", "http://localhost:3000");

    const loaded = await PDFDocument.load(result.bytes);
    expect(loaded.getPageCount()).toBe(3);
  });

  it("throws NotFoundError when work order does not exist", async () => {
    mockDetailRow = null;

    await expect(workOrderPdfService("missing-uuid", "http://localhost:3000")).rejects.toThrow(
      new NotFoundError("Surat Perintah Kerja tidak ditemukan"),
    );
  });
});

describe("workOrderPdfHandler HTTP integration", () => {
  beforeEach(() => {
    mockDetailRow = null;
    mockVoucherRow = null;
    mockUserRow = null;
    mockRedisSetnxVal = 0;
    resetRedisMock();
    applyRedisMocks();
  });

  it("returns 200 application/pdf with Content-Disposition attachment header", async () => {
    mockDetailRow = { ...MOCK_DB_ROW, hasTravelAllowance: false };
    mockUserRow = { name: "Test User", username: "test_user" };

    const req = new NextRequest("http://localhost/api/v1/documents/work-orders/wo-1/pdf");
    const response = await workOrderPdfHandler(
      req,
      { id: "user-uuid-1" },
      { params: Promise.resolve({ id: "wo-1" }) },
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/pdf");
    expect(response.headers.get("content-disposition")).toBe(
      'attachment; filename="SPK-260110-0017-2026-01-10.pdf"',
    );

    const bytes = new Uint8Array(await response.arrayBuffer());
    expect(Buffer.from(bytes.slice(0, 5)).toString("ascii")).toBe("%PDF-");
  });

  it("returns 404 JSON envelope when work order is not found", async () => {
    mockDetailRow = null;

    const req = new NextRequest("http://localhost/api/v1/documents/work-orders/missing/pdf");
    const response = await workOrderPdfHandler(
      req,
      {},
      { params: Promise.resolve({ id: "missing" }) },
    );

    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toContain("application/json");
    const body: { success: boolean; error: { message: string } } = await response.json();
    expect(body.success).toBe(false);
    expect(body.error.message).toBe("Surat Perintah Kerja tidak ditemukan");
  });

  it("returns 422 JSON envelope when id param is missing", async () => {
    const req = new NextRequest("http://localhost/api/v1/documents/work-orders/pdf");
    const response = await workOrderPdfHandler(req, {}, { params: Promise.resolve({}) });

    expect(response.status).toBe(422);
    const body: { success: boolean; error: { code: string } } = await response.json();
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("MISSING_ID");
  });
});
