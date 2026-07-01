import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NextRequest } from "next/server";

// ── Helper to resolve Drizzle table names ──────────────────────────────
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

// ── mock data states ───────────────────────────────────────────────────
let mockVouchers: Record<string, unknown>[] = [];
let mockRedemptions: Record<string, unknown>[] = [];

// Work-order join result shape
let mockWorkOrderJoin: { driverName: string; vehiclePlate: string; destinationName: string }[] = [];

// ── mock audit service ─────────────────────────────────────────────────
const mockAuditLog = mock(() => Promise.resolve());
mock.module("@/modules/audit/audit.service", () => ({
  auditService: { log: mockAuditLog },
}));

// ── mock qrcode ────────────────────────────────────────────────────────
mock.module("qrcode", () => ({
  default: {
    toString: mock(() => Promise.resolve("<svg></svg>")),
  },
}));

// ── mock qr token verification ─────────────────────────────────────────
const mockVerifyQrToken = mock((token: string) => {
  if (token === "valid-token") {
    return Promise.resolve({ voucherId: VOUCHER_UUID, nonce: "nonce-1" });
  }
  return Promise.resolve(null);
});
mock.module("@/lib/qr", () => ({
  verifyQrToken: mockVerifyQrToken,
  signQrToken: mock(async () => "mocked-token"),
  newNonce: mock(() => "mocked-nonce"),
}));

// ── mock db/client (Drizzle mock builder) ──────────────────────────────
mock.module("@/db/client", () => {
  const buildSelectChain = (getResults: () => Record<string, unknown>[]) => {
    const chain: Record<string, unknown> = {
      from: (_table: unknown) => chain,
      innerJoin: (_table: unknown, _cond: unknown) => chain,
      where: (_cond: unknown) => chain,
      orderBy: (_ord: unknown) => chain,
      limit: (_n: number) => Promise.resolve(getResults()),
      // eslint-disable-next-line unicorn/no-thenable
      then: (resolve: (val: Record<string, unknown>[]) => void) => resolve(getResults()),
      for: (_mode: string) => ({
        // eslint-disable-next-line unicorn/no-thenable
        then: (resolve: (val: Record<string, unknown>[]) => void) => resolve(getResults()),
      }),
    };
    return chain;
  };

  const selectMock = (_fields: unknown) => {
    return {
      from: (table: unknown) => {
        const tableName = getTableName(table);
        if (tableName === "work_orders") {
          return buildSelectChain(() => mockWorkOrderJoin);
        }
        return buildSelectChain(() => mockVouchers);
      },
    };
  };

  const updateMock = (_table: unknown) => ({
    set: (values: Record<string, unknown>) => ({
      where: (_cond: unknown) => {
        if (mockVouchers[0]) {
          mockVouchers[0] = { ...mockVouchers[0], ...values };
        }
        return Promise.resolve();
      },
    }),
  });

  const insertMock = (_table: unknown) => ({
    values: (values: Record<string, unknown>) => {
      mockRedemptions.push(values);
      return Promise.resolve();
    },
  });

  type DbMockType = {
    select: typeof selectMock;
    update: typeof updateMock;
    insert: typeof insertMock;
    transaction: (cb: (tx: DbMockType) => Promise<void>) => Promise<void>;
  };

  const dbMock: DbMockType = {
    select: selectMock,
    update: updateMock,
    insert: insertMock,
    transaction: async (cb) => cb(dbMock),
  };

  return { db: dbMock };
});

// ── Stable UUID used as voucher id in all tests ────────────────────────
const VOUCHER_UUID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";

// ── Import service & handler after mocks are fully defined ──────────────
const { voucherRedeemHandler } = await import("./voucher-redeem.handler");

// ── Shared voucher row factory ─────────────────────────────────────────
function makeVoucher(overrides: Partial<Record<string, unknown>> = {}): Record<string, unknown> {
  return {
    id: VOUCHER_UUID,
    workOrderId: "wo-1",
    type: "primary",
    amount: "500000.00",
    qrToken: "valid-token",
    status: "active",
    ...overrides,
  };
}

describe("voucherRedeemHandler HTTP integration", () => {
  beforeEach(() => {
    mockVouchers = [];
    mockRedemptions = [];
    mockWorkOrderJoin = [];
    mockAuditLog.mockClear();
    mockVerifyQrToken.mockClear();
  });

  it("returns 200 OK with beautiful success HTML page on happy path", async () => {
    mockVouchers = [makeVoucher()];
    mockWorkOrderJoin = [
      { driverName: "Yusuf", vehiclePlate: "B 9898 AKK", destinationName: "Ciawi" },
    ];

    const req = new NextRequest(
      `http://localhost/api/v1/documents/vouchers/${VOUCHER_UUID}/redeem?t=valid-token`,
    );
    const res = await voucherRedeemHandler(req, {
      params: Promise.resolve({ id: VOUCHER_UUID }),
    });

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/html; charset=utf-8");
    const html = await res.text();
    expect(html).toContain("Pencairan Berhasil");
    expect(html).toContain("Yusuf");
  });

  it("returns 409 error HTML page when token is bad", async () => {
    mockVouchers = [makeVoucher()];

    const req = new NextRequest(
      `http://localhost/api/v1/documents/vouchers/${VOUCHER_UUID}/redeem?t=mismatched-token`,
    );
    const res = await voucherRedeemHandler(req, {
      params: Promise.resolve({ id: VOUCHER_UUID }),
    });

    expect(res.status).toBe(409);
    expect(res.headers.get("content-type")).toBe("text/html; charset=utf-8");
    const html = await res.text();
    expect(html).toContain("Pencairan Gagal");
    expect(html).toContain("QR_INVALIDATED");
  });

  it("returns 400 error HTML page when id is not a valid UUID", async () => {
    const req = new NextRequest(
      "http://localhost/api/v1/documents/vouchers/not-a-uuid/redeem?t=valid-token",
    );
    const res = await voucherRedeemHandler(req, {
      params: Promise.resolve({ id: "not-a-uuid" }),
    });

    expect(res.status).toBe(400);
    expect(res.headers.get("content-type")).toBe("text/html; charset=utf-8");
  });
});
