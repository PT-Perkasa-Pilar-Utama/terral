import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NextRequest } from "next/server";

// ── mock data states ───────────────────────────────────────────────────
let mockVouchers: Record<string, unknown>[] = [];
let mockRedemptions: Record<string, unknown>[] = [];

// ── mock audit service ─────────────────────────────────────────────────
const mockAuditLog = mock(() => Promise.resolve());
mock.module("@/modules/audit/audit.service", () => ({
  auditService: { log: mockAuditLog },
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
      from: (_table: unknown) => {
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
const ACTOR_UUID = "cashier-uuid-123456";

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
    issuedAt: new Date(),
    reprintCount: 0,
    ...overrides,
  };
}

describe("voucherRedeemHandler HTTP integration", () => {
  beforeEach(() => {
    mockVouchers = [];
    mockRedemptions = [];
    mockAuditLog.mockClear();
    mockVerifyQrToken.mockClear();
  });

  it("returns 200 OK and JSON response on happy path", async () => {
    mockVouchers = [makeVoucher()];

    const req = new NextRequest(
      `http://localhost/api/v1/documents/vouchers/${VOUCHER_UUID}/redeem?t=valid-token`,
      { method: "POST" },
    );
    const res = await voucherRedeemHandler(
      req,
      { id: ACTOR_UUID, role: "cashier", jti: "mock-jti" },
      { params: Promise.resolve({ id: VOUCHER_UUID }) },
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.voucher_id).toBe(VOUCHER_UUID);
    expect(json.data.status).toBe("redeemed");
  });

  it("returns 409 error when token is bad", async () => {
    mockVouchers = [makeVoucher()];

    const req = new NextRequest(
      `http://localhost/api/v1/documents/vouchers/${VOUCHER_UUID}/redeem?t=mismatched-token`,
      { method: "POST" },
    );
    const res = await voucherRedeemHandler(
      req,
      { id: ACTOR_UUID, role: "cashier", jti: "mock-jti" },
      { params: Promise.resolve({ id: VOUCHER_UUID }) },
    );

    expect(res.status).toBe(409);
    const json = await res.json();
    expect(json.success).toBe(false);
    expect(json.error.code).toBe("QR_INVALIDATED");
  });

  it("returns 400 error when id is not a valid UUID", async () => {
    const req = new NextRequest(
      "http://localhost/api/v1/documents/vouchers/not-a-uuid/redeem?t=valid-token",
      { method: "POST" },
    );
    const res = await voucherRedeemHandler(
      req,
      { id: ACTOR_UUID, role: "cashier", jti: "mock-jti" },
      { params: Promise.resolve({ id: "not-a-uuid" }) },
    );

    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.success).toBe(false);
  });
});
