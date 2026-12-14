/* eslint-disable unicorn/no-thenable */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NotFoundError } from "@/lib/errors";
import { NextRequest } from "next/server";
import type { WorkOrderPrintRow } from "../documents.repository";
import { redisMock, resetRedisMock } from "@/test-utils/redis-mock";

// ── Drizzle Mock Chain Builder ──────────────────────────────────────────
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
  // If selecting columns that represent a user
  if (arg && typeof arg === "object" && "username" in arg) {
    return createDrizzleMock(mockUserRow ? [mockUserRow] : []);
  }
  // If selecting columns that represent a voucher (has qrToken)
  if (arg && typeof arg === "object" && "qrToken" in arg) {
    return createDrizzleMock(mockVoucherRow ? [mockVoucherRow] : []);
  }
  return createDrizzleMock(mockDetailRow ? [mockDetailRow] : []);
});

let mockRedisSetnxVal: number = 1;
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

mock.module("qrcode", () => ({
  default: {
    toString: mock((url: string) => {
      return Promise.resolve(`<svg data-url="${url}"></svg>`);
    }),
  },
}));

mock.module("@/db/client", () => ({
  db: {
    select: mockSelect,
  },
}));

// Load services after mock is defined
const { workOrderPrintService } = await import("./work-order-print.service");
const { workOrderPrintHandler } = await import("./work-order-print.handler");

// ── Typed mock data ─────────────────────────────────────────────────────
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
  originLocation: {
    id: "loc-origin-uuid",
    name: "Ciamis",
  },
  destinationLocation: {
    id: "loc-dest-uuid",
    name: "Cianjur",
  },
  vehicle: {
    id: "vehicle-uuid",
    plateNumber: "B 9898 AKK",
  },
  driver: {
    id: "driver-uuid",
    name: "Yusuf",
  },
  additionalVoucher: {
    id: "voucher-additional-uuid",
    amount: "100000.00",
  },
};

const MOCK_VOUCHER_ROW = {
  id: "voucher-uuid-1",
  workOrderId: "work-order-uuid-1",
  type: "primary",
  amount: "500000.00",
  qrToken: "v1.voucher-uuid-1.sig1",
  status: "active",
  issuedAt: new Date(),
  reprintCount: 0,
};

// ── Tests ───────────────────────────────────────────────────────────────
describe("workOrderPrintService", () => {
  beforeEach(() => {
    mockDetailRow = null;
    mockVoucherRow = null;
    mockUserRow = null;
    mockRedisSetnxVal = 1;
    resetRedisMock();
    applyRedisMocks();
  });

  it("returns full dynamic A5 Portrait HTML on happy path (no travel allowance)", async () => {
    mockDetailRow = {
      ...MOCK_DB_ROW,
      hasTravelAllowance: false,
    };

    const html = await workOrderPrintService("work-order-uuid-1", "http://localhost:3000", {
      name: "Fieldman A",
      username: "fieldman_a",
    });

    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("<html");
    expect(html).toContain("PT BANGUN DJAJA SENTOSA");
    expect(html).toContain("SURAT PERINTAH KERJA");
    expect(html).toContain("260110-0017");
    expect(html).not.toContain("TM.INT");
    expect(html).toContain('Pelanggan</td><td class="value">PT Pembangunan Berkah Indonesia</td>');
    expect(html).not.toContain("PT Pembangunan Berkah Indonesia - PBI");
    expect(html).toContain("Dicetak oleh: Fieldman A (fieldman_a)");

    // Contains copy badges
    expect(html).toContain("SALINAN 1 - ARSIP OPERASIONAL KANTOR");
    expect(html).toContain("SALINAN 2 - ARSIP DRIVER / SOPIR");
    expect(html).not.toContain("Dibuat Oleh");

    // Should NOT contain the travel allowance voucher card
    expect(html).not.toContain("VOUCHER UANG JALAN");
    expect(html).not.toContain("JANGAN SAMPAI HILANG");
  });

  it("includes voucher page on first print when hasTravelAllowance is true", async () => {
    mockDetailRow = MOCK_DB_ROW;
    mockVoucherRow = MOCK_VOUCHER_ROW;
    mockRedisSetnxVal = 1; // setnx returns 1 (success, first print)

    const html = await workOrderPrintService("work-order-uuid-1", "http://localhost:3000");

    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("260110-0017");
    expect(html).not.toContain("TM.INT");
    expect(html).toContain("SALINAN 1 - ARSIP OPERASIONAL KANTOR");
    expect(html).toContain("SALINAN 2 - ARSIP DRIVER / SOPIR");

    // Must contain Page 3: Travel Allowance Voucher
    expect(html).toContain("VOUCHER UANG JALAN");
    expect(html).toContain("Yusuf");
    expect(html).toContain("B 9898 AKK");
    expect(html).toContain("Cianjur");
    expect(html).toContain("Rp. 500,000.-");
    expect(html).toContain("v1.voucher-uuid-1.sig1");
    expect(html).toContain("JANGAN SAMPAI HILANG");
    expect(mockRedisSetnx).toHaveBeenCalled();
  });

  it("excludes voucher page on subsequent prints (reprints) when hasTravelAllowance is true", async () => {
    mockDetailRow = MOCK_DB_ROW;
    mockVoucherRow = MOCK_VOUCHER_ROW;
    mockRedisSetnxVal = 0; // setnx returns 0 (already exists, reprint)

    const html = await workOrderPrintService("work-order-uuid-1", "http://localhost:3000");

    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("260110-0017");
    expect(html).not.toContain("TM.INT");
    expect(html).toContain("SALINAN 1 - ARSIP OPERASIONAL KANTOR");
    expect(html).toContain("SALINAN 2 - ARSIP DRIVER / SOPIR");

    // Should NOT contain the travel allowance voucher card
    expect(html).not.toContain("VOUCHER UANG JALAN");
    expect(html).not.toContain("JANGAN SAMPAI HILANG");
    expect(mockRedisSetnx).toHaveBeenCalled();
  });

  it("gracefully falls back to include voucher page when Redis setnx throws an error", async () => {
    mockDetailRow = MOCK_DB_ROW;
    mockVoucherRow = MOCK_VOUCHER_ROW;
    mockRedisSetnxVal = -1; // throws connection error

    const html = await workOrderPrintService("work-order-uuid-1", "http://localhost:3000");

    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("260110-0017");
    expect(html).not.toContain("TM.INT");
    expect(html).toContain("SALINAN 1 - ARSIP OPERASIONAL KANTOR");
    expect(html).toContain("SALINAN 2 - ARSIP DRIVER / SOPIR");

    // Falls back to including the voucher card
    expect(html).toContain("VOUCHER UANG JALAN");
    expect(html).toContain("JANGAN SAMPAI HILANG");
    expect(mockRedisSetnx).toHaveBeenCalled();
  });

  it("gracefully omits/shows - for material & DO if orderType is trucking_only", async () => {
    mockDetailRow = {
      ...MOCK_DB_ROW,
      orderType: "trucking_only",
      deliveryOrderNumber: null,
      material: null,
      hasTravelAllowance: false,
    };

    const html = await workOrderPrintService("work-order-uuid-1", "http://localhost:3000");
    expect(html).toContain("Trucking Only");
    expect(html).toContain("-");
  });

  it("throws NotFoundError when the work order does not exist", async () => {
    mockDetailRow = null;

    await expect(
      workOrderPrintService("non-existent-uuid", "http://localhost:3000"),
    ).rejects.toThrow(new NotFoundError("Surat Perintah Kerja tidak ditemukan"));
  });
});

describe("workOrderPrintHandler HTTP integration", () => {
  beforeEach(() => {
    mockDetailRow = null;
    mockVoucherRow = null;
    mockUserRow = null;
  });

  it("returns 200 OK and raw text/html on happy path", async () => {
    mockDetailRow = MOCK_DB_ROW;
    mockUserRow = { name: "Test User", username: "test_user" };

    const req = new NextRequest("http://localhost/api/v1/documents/work-orders/work-order-uuid-1");
    const ctx = {
      params: Promise.resolve({ id: "work-order-uuid-1" }),
    };

    const response = await workOrderPrintHandler(req, { id: "user-uuid-1" }, ctx);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");

    const text = await response.text();
    expect(text).toContain("<!DOCTYPE html>");
    expect(text).toContain("PT BANGUN DJAJA SENTOSA");
    expect(text).toContain("Dicetak oleh: Test User (test_user)");
  });

  it("returns 404 JSON error envelope when work order is not found", async () => {
    mockDetailRow = null;

    const req = new NextRequest("http://localhost/api/v1/documents/work-orders/invalid-uuid");
    const ctx = {
      params: Promise.resolve({ id: "invalid-uuid" }),
    };

    const response = await workOrderPrintHandler(req, {}, ctx);
    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toContain("application/json");

    const body = await response.json();
    expect(body.success).toBe(false);
    expect(body.error.message).toBe("Surat Perintah Kerja tidak ditemukan");
  });

  it("returns 422 UNPROCESSABLE_ENTITY if id is missing in RouteContext", async () => {
    const req = new NextRequest("http://localhost/api/v1/documents/work-orders");
    const ctx = {
      params: Promise.resolve({}),
    };

    const response = await workOrderPrintHandler(req, {}, ctx);
    expect(response.status).toBe(422);

    const body = await response.json();
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("MISSING_ID");
  });
});
