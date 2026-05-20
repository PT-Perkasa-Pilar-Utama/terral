import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NotFoundError, ConflictError } from "@/lib/errors";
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

// Work-order join result shape (matches WorkOrderPrintJoinRow)
let mockWorkOrderJoin: { driverName: string; vehiclePlate: string; destinationName: string }[] = [];

// ── mock audit service ─────────────────────────────────────────────────
const mockAuditLog = mock(
  (
    _tx: unknown,
    _input: {
      userId: string | null;
      module: string;
      entityType: string;
      entityId: string;
      action: string;
      beforeState: Record<string, unknown> | null;
      afterState: Record<string, unknown> | null;
      ipAddress: string | null;
    },
  ) => Promise.resolve(),
);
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
const { voucherRedeemService } = await import("./voucher-redeem.service");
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

describe("voucherRedeemService", () => {
  beforeEach(() => {
    mockVouchers = [];
    mockRedemptions = [];
    mockWorkOrderJoin = [];
    mockAuditLog.mockClear();
    mockVerifyQrToken.mockClear();
  });

  it("successfully redeems active voucher and records audit log in the transaction", async () => {
    mockVouchers = [makeVoucher()];
    mockWorkOrderJoin = [
      { driverName: "Yusuf", vehiclePlate: "B 9898 AKK", destinationName: "Ciawi" },
    ];

    const res = await voucherRedeemService({
      voucherId: VOUCHER_UUID,
      token: "valid-token",
      ipAddress: "192.168.1.1",
    });

    expect(res.html).toContain("Pencairan Berhasil");
    expect(res.html).toContain("Rp. 500.000.-");
    expect(res.html).toContain("Yusuf");
    expect(res.html).toContain("B 9898 AKK");
    expect(res.html).toContain("Ciawi");

    expect(mockVouchers[0]?.status).toBe("redeemed");
    expect(mockRedemptions.length).toBe(1);
    expect(mockRedemptions[0]?.sourceIp).toBe("192.168.1.1");
    expect(mockRedemptions[0]?.qrTokenUsed).toBe("valid-token");

    expect(mockAuditLog).toHaveBeenCalled();
    const call = mockAuditLog.mock.calls[0];
    if (!call) throw new Error("Expected audit log to be called");
    const auditArgs = call[1] as {
      action: string;
      userId: null;
      beforeState: Record<string, unknown>;
      afterState: Record<string, unknown>;
    };
    expect(auditArgs.action).toBe("redeem_voucher");
    expect(auditArgs.userId).toBeNull();
    expect(auditArgs.beforeState).toEqual({ id: VOUCHER_UUID, status: "active" });
    expect(auditArgs.afterState?.status).toBe("redeemed");
  });

  it("throws NotFoundError when voucher id is not found", async () => {
    mockVouchers = [];
    await expect(
      voucherRedeemService({
        voucherId: VOUCHER_UUID,
        token: "valid-token",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(NotFoundError);
  });

  it("throws ConflictError ALREADY_REDEEMED when voucher is already redeemed", async () => {
    mockVouchers = [makeVoucher({ status: "redeemed" })];
    await expect(
      voucherRedeemService({
        voucherId: VOUCHER_UUID,
        token: "valid-token",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(new ConflictError("ALREADY_REDEEMED", "Voucher sudah dicairkan sebelumnya."));
  });

  it("throws ConflictError QR_INVALIDATED when voucher is reprint-invalidated", async () => {
    mockVouchers = [makeVoucher({ status: "invalidated" })];
    await expect(
      voucherRedeemService({
        voucherId: VOUCHER_UUID,
        token: "valid-token",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(
      new ConflictError("QR_INVALIDATED", "Token QR tidak valid atau sudah kedaluwarsa."),
    );
  });

  it("throws ConflictError QR_INVALIDATED when token is mismatched or invalid signature", async () => {
    mockVouchers = [makeVoucher()];
    await expect(
      voucherRedeemService({
        voucherId: VOUCHER_UUID,
        token: "invalid-token",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(
      new ConflictError("QR_INVALIDATED", "Token QR tidak valid atau sudah kedaluwarsa."),
    );
  });
});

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
