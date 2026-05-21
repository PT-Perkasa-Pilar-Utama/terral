/* eslint-disable unicorn/no-thenable */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NotFoundError } from "@/lib/errors";
import { NextRequest } from "next/server";

// ── mock data states ───────────────────────────────────────────────────
let mockVouchers: Array<{
  id: string;
  workOrderId: string;
  type: "primary" | "additional";
  amount: string;
  qrToken: string;
  status: "active" | "invalidated" | "redeemed";
  reprintCount?: number;
  issuedAt?: Date;
}> = [];

let mockWorkOrders: Array<{
  id: string;
  driverId: string;
  vehicleId: string;
  destinationLocationId: string;
}> = [];

let mockDrivers: Array<{
  id: string;
  name: string;
}> = [];

let mockVehicles: Array<{
  id: string;
  plateNumber: string;
}> = [];

let mockLocations: Array<{
  id: string;
  name: string;
}> = [];

// ── mock qrcode ────────────────────────────────────────────────────────
mock.module("qrcode", () => ({
  default: {
    toString: mock((url: string) => {
      return Promise.resolve(`<svg data-url="${url}"></svg>`);
    }),
  },
}));

// ── Drizzle mock helpers ───────────────────────────────────────────────
function getTableName(table: unknown): string {
  if (table && (typeof table === "object" || typeof table === "function")) {
    const symbols = Object.getOwnPropertySymbols(table);
    const nameSymbol = symbols.find((s) => s.toString() === "Symbol(drizzle:Name)");
    if (nameSymbol && nameSymbol in table) {
      const val = Reflect.get(table, nameSymbol);
      if (typeof val === "string") return val;
    }
  }
  return "";
}

function extractConditionFilters(
  condition: unknown,
  filters: Record<string, unknown> = {},
): Record<string, unknown> {
  if (!condition) return filters;
  const condObj = condition as Record<string, unknown>;
  if (condObj.queryChunks && Array.isArray(condObj.queryChunks)) {
    let currentColumn: string | null = null;
    for (const chunk of condObj.queryChunks) {
      if (chunk && typeof chunk === "object") {
        const chunkObj = chunk as Record<string, unknown>;
        if ("name" in chunkObj && typeof chunkObj.name === "string") {
          currentColumn = chunkObj.name;
        } else if ("value" in chunkObj && currentColumn) {
          if (!Array.isArray(chunkObj.value)) {
            filters[currentColumn] = chunkObj.value;
            currentColumn = null;
          }
        } else if (chunkObj.queryChunks) {
          extractConditionFilters(chunkObj, filters);
        }
      }
    }
  }
  return filters;
}

// ── mock db/client (Drizzle mock builder) ──────────────────────────────
const mockSelect = mock((_fields: unknown) => {
  let targetTable: unknown = null;
  let targetCondition: unknown = null;

  const chain = {
    from: (table: unknown) => {
      targetTable = table;
      return chain;
    },
    innerJoin: () => {
      return chain;
    },
    where: (condition: unknown) => {
      targetCondition = condition;
      return chain;
    },
    orderBy: () => {
      return chain;
    },
    limit: async (_n: number) => {
      const tableName = getTableName(targetTable);
      const filters = extractConditionFilters(targetCondition);

      if (tableName === "vouchers") {
        let results = [...mockVouchers];

        if (filters.id) {
          results = results.filter((r) => r.id === filters.id);
        }
        if (filters.type) {
          results = results.filter((r) => r.type === filters.type);
        }
        if (filters.work_order_id) {
          results = results.filter((r) => r.workOrderId === filters.work_order_id);
        }

        results.sort((a, b) => {
          const repA = a.reprintCount ?? 0;
          const repB = b.reprintCount ?? 0;
          if (repA !== repB) return repB - repA;

          const dateA = a.issuedAt ? new Date(a.issuedAt).getTime() : 0;
          const dateB = b.issuedAt ? new Date(b.issuedAt).getTime() : 0;
          return dateB - dateA;
        });

        return results;
      }

      if (tableName === "work_orders") {
        const woId = filters.id;
        const wo = mockWorkOrders.find((r) => r.id === woId);
        if (!wo) return [];

        const driver = mockDrivers.find((r) => r.id === wo.driverId);
        const vehicle = mockVehicles.find((r) => r.id === wo.vehicleId);
        const loc = mockLocations.find((r) => r.id === wo.destinationLocationId);

        if (!driver || !vehicle || !loc) return [];

        return [
          {
            driverName: driver.name,
            vehiclePlate: vehicle.plateNumber,
            destinationName: loc.name,
          },
        ];
      }

      return [];
    },
  };
  return chain;
});

mock.module("@/db/client", () => ({
  db: {
    select: mockSelect,
  },
}));

// ── dynamic imports after mocks ────────────────────────────────────────
const { voucherPrintService } = await import("./voucher-print.service");
const { voucherPrintHandler } = await import("./voucher-print.handler");

// ── Tests ──────────────────────────────────────────────────────────────
describe("voucherPrintService", () => {
  beforeEach(() => {
    mockVouchers = [];
    mockWorkOrders = [];
    mockDrivers = [];
    mockVehicles = [];
    mockLocations = [];
    mockSelect.mockClear();
  });

  it("returns full dynamic premium HTML with SVG QR on happy path", async () => {
    mockVouchers = [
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
    mockWorkOrders = [
      {
        id: "work-order-uuid-1",
        driverId: "driver-1",
        vehicleId: "vehicle-1",
        destinationLocationId: "location-1",
      },
    ];
    mockDrivers = [{ id: "driver-1", name: "Yusuf" }];
    mockVehicles = [{ id: "vehicle-1", plateNumber: "B 9898 AKK" }];
    mockLocations = [{ id: "location-1", name: "Cianjur" }];

    const html = await voucherPrintService("voucher-uuid-1", "http://localhost:3000");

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

  it("escapes HTML special characters in DB-sourced fields", async () => {
    mockVouchers = [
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
    mockWorkOrders = [
      {
        id: "work-order-xss-1",
        driverId: "driver-xss",
        vehicleId: "vehicle-xss",
        destinationLocationId: "location-xss",
      },
    ];
    // Simulate malicious master-data values with HTML injection payloads
    mockDrivers = [{ id: "driver-xss", name: "Ali <script>alert(1)</script>" }];
    mockVehicles = [{ id: "vehicle-xss", plateNumber: 'B 1 "</td><b>x' }];
    mockLocations = [{ id: "location-xss", name: "Cianjur & 'Selatan'" }];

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
    mockVouchers = [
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
    mockWorkOrders = [
      {
        id: "work-order-uuid-1",
        driverId: "driver-1",
        vehicleId: "vehicle-1",
        destinationLocationId: "location-1",
      },
    ];
    mockDrivers = [{ id: "driver-1", name: "Yusuf" }];
    mockVehicles = [{ id: "vehicle-1", plateNumber: "B 9898 AKK" }];
    mockLocations = [{ id: "location-1", name: "Cianjur" }];

    const html = await voucherPrintService("voucher-uuid-1", "http://localhost:3000");

    // Must use the reprinted voucher ID and reprinted QR token in the SVG link
    expect(html).toContain("voucher-uuid-reprinted");
    expect(html).toContain("v1.voucher-uuid-reprinted.nonce2.sig2");
  });

  it("throws NotFoundError when the voucher does not exist", async () => {
    mockVouchers = []; // Not found

    await expect(voucherPrintService("non-existent-uuid", "http://localhost:3000")).rejects.toThrow(
      new NotFoundError("Voucher tidak ditemukan"),
    );
  });

  it("throws NotFoundError when querying an additional voucher type through primary print service", async () => {
    mockVouchers = [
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
    mockWorkOrders = [
      {
        id: "work-order-uuid-1",
        driverId: "driver-1",
        vehicleId: "vehicle-1",
        destinationLocationId: "location-1",
      },
    ];
    mockDrivers = [{ id: "driver-1", name: "Yusuf" }];
    mockVehicles = [{ id: "vehicle-1", plateNumber: "B 9898 AKK" }];
    mockLocations = [{ id: "location-1", name: "Cianjur" }];

    await expect(
      voucherPrintService("voucher-additional-1", "http://localhost:3000"),
    ).rejects.toThrow(new NotFoundError("Voucher tidak ditemukan"));
  });

  it("throws NotFoundError when the work order does not exist", async () => {
    mockVouchers = [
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
    mockWorkOrders = []; // Work order missing

    await expect(voucherPrintService("voucher-uuid-1", "http://localhost:3000")).rejects.toThrow(
      new NotFoundError("Surat Perintah Kerja tidak ditemukan"),
    );
  });
});

describe("voucherPrintHandler HTTP integration", () => {
  beforeEach(() => {
    mockVouchers = [];
    mockWorkOrders = [];
    mockDrivers = [];
    mockVehicles = [];
    mockLocations = [];
    mockSelect.mockClear();
  });

  it("returns 200 OK and raw text/html on happy path", async () => {
    mockVouchers = [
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
    mockWorkOrders = [
      {
        id: "work-order-uuid-1",
        driverId: "driver-1",
        vehicleId: "vehicle-1",
        destinationLocationId: "location-1",
      },
    ];
    mockDrivers = [{ id: "driver-1", name: "Yusuf" }];
    mockVehicles = [{ id: "vehicle-1", plateNumber: "B 9898 AKK" }];
    mockLocations = [{ id: "location-1", name: "Cianjur" }];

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
    mockVouchers = []; // Not found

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
