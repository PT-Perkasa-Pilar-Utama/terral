/* eslint-disable unicorn/no-thenable */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import { PageSizes, PDFDocument } from "pdf-lib";
import { NextRequest } from "next/server";
import {
  readFirstPageText,
  readPageText,
  readPageTextPositions,
} from "./work-order-pdf-content.test-helper";
import { NotFoundError } from "@/lib/errors";
import type { WorkOrderPrintRow } from "../documents.repository";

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
let mockUserRow: Record<string, unknown> | null = null;

const mockSelect = mock((arg?: unknown) => {
  if (arg && typeof arg === "object" && "username" in arg) {
    return createDrizzleMock(mockUserRow ? [mockUserRow] : []);
  }
  return createDrizzleMock(mockDetailRow ? [mockDetailRow] : []);
});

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

describe("workOrderPdfService", () => {
  beforeEach(() => {
    mockDetailRow = null;
    mockUserRow = null;
  });

  it("generates 2-page A5 landscape PDF using raw workOrderNumber when no travel allowance", async () => {
    mockDetailRow = { ...MOCK_DB_ROW, hasTravelAllowance: false };

    const result = await workOrderPdfService("work-order-uuid-1", {
      name: "Fieldman A",
      username: "fieldman_a",
    });

    expect(result.filename).toBe("SPK-260110-0017-2026-01-10.pdf");
    expect(result.filename).not.toContain("TM.INT");

    const loaded = await PDFDocument.load(result.bytes);
    expect(loaded.getPageCount()).toBe(2);
    expect(loaded.getTitle()).toBe("SPK - 260110-0017");
    const [height, width] = PageSizes.A5;
    for (const page of loaded.getPages()) {
      expect(page.getSize()).toEqual({ width, height });
    }
  });

  it("renders the SPK header without the placeholder and the customer name without initials", async () => {
    mockDetailRow = { ...MOCK_DB_ROW, hasTravelAllowance: false };

    const result = await workOrderPdfService("work-order-uuid-1");
    const text = readFirstPageText(await PDFDocument.load(result.bytes));
    expect(text).toContain("PT BANGUN DJAJA SENTOSA");
    expect(text).not.toContain("LOGISTICS & TRANSPORTATION SERVICES");

    expect(text).toContain("PT Pembangunan Berkah Indonesia");
    expect(text).not.toContain("PBI");
  });

  it("generates a standalone 2-page SPK PDF without embedding the voucher", async () => {
    mockDetailRow = MOCK_DB_ROW;

    const result = await workOrderPdfService("work-order-uuid-1");

    const loaded = await PDFDocument.load(result.bytes);
    expect(loaded.getPageCount()).toBe(2);
  });

  it("keeps long valid work order details and both copy footers within the printable page", async () => {
    const longName =
      "PT BANGUNAN MAJU BERSAMA INDONESIA CABANG KALIMANTAN SELATAN UTARA TIMUR BARAT TENGAH";
    mockDetailRow = {
      ...MOCK_DB_ROW,
      customer: { ...MOCK_DB_ROW.customer, name: longName },
      material: { id: "material-uuid", code: "SCR-B", name: longName },
      originLocation: { ...MOCK_DB_ROW.originLocation, name: longName },
      destinationLocation: { ...MOCK_DB_ROW.destinationLocation, name: longName },
    };

    const result = await workOrderPdfService("work-order-uuid-1", {
      name: "Fieldman A",
      username: "fieldman_a",
    });
    const pdf = await PDFDocument.load(result.bytes);
    const pageTexts = pdf.getPages().map((_, index) => readPageText(pdf, index));
    for (let index = 0; index < pdf.getPageCount(); index += 1) {
      const positions = readPageTextPositions(pdf, index);
      expect(positions.length).toBeGreaterThan(0);
      expect(Math.min(...positions)).toBeGreaterThanOrEqual(38);
      expect(Math.max(...positions)).toBeLessThan(pdf.getPage(index).getHeight() - 20);
    }
    expect(pageTexts.join(" ").match(/Dicetak oleh/g)).toHaveLength(2);
    expect(pageTexts.join(" ").match(/Total Uang Jalan/g)).toHaveLength(2);
  });

  it("preserves maximum-length names and long unbroken values across continuation pages", async () => {
    const longName = `${"PELANGGAN ".repeat(24)}AKHIR`;
    const unbrokenMaterial = "X".repeat(255);
    mockDetailRow = {
      ...MOCK_DB_ROW,
      customer: { ...MOCK_DB_ROW.customer, name: longName },
      material: { id: "material-uuid", code: "SCR-B", name: unbrokenMaterial },
      originLocation: { ...MOCK_DB_ROW.originLocation, name: longName },
      destinationLocation: { ...MOCK_DB_ROW.destinationLocation, name: longName },
    };

    const result = await workOrderPdfService("work-order-uuid-1", {
      name: "N".repeat(255),
      username: "U".repeat(78),
    });
    const pdf = await PDFDocument.load(result.bytes);
    const pages = pdf.getPages().map((_, index) => readPageText(pdf, index));
    const secondCopy = pages.findIndex((text) => text.includes("SALINAN 2 - ARSIP DRIVER"));
    expect(secondCopy).toBeGreaterThan(0);
    const office = pages.slice(0, secondCopy).join(" ");
    const driver = pages.slice(secondCopy).join(" ");
    for (const copy of [office, driver]) {
      expect(copy.match(/AKHIR/g)).toHaveLength(3);
      expect(copy.match(/X/g)).toHaveLength(255);
      expect(copy.match(/Dicetak oleh/g)).toHaveLength(1);
      expect(copy.match(/Total Uang Jalan/g)).toHaveLength(1);
    }
    for (let index = 0; index < pdf.getPageCount(); index += 1) {
      const positions = readPageTextPositions(pdf, index);
      const [height, width] = PageSizes.A5;
      expect(pdf.getPage(index).getSize()).toEqual({ width, height });
      expect(positions.length).toBeGreaterThan(0);
      expect(Math.min(...positions)).toBeGreaterThanOrEqual(38);
      expect(Math.max(...positions)).toBeLessThan(pdf.getPage(index).getHeight() - 20);
    }
  });

  it("throws NotFoundError when work order does not exist", async () => {
    mockDetailRow = null;

    await expect(workOrderPdfService("missing-uuid")).rejects.toThrow(
      new NotFoundError("Surat Perintah Kerja tidak ditemukan"),
    );
  });
});

describe("workOrderPdfHandler HTTP integration", () => {
  beforeEach(() => {
    mockDetailRow = null;
    mockUserRow = null;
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
