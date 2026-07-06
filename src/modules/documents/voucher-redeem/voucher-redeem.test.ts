import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NotFoundError, ConflictError } from "@/lib/errors";

// ── Helper to resolve Drizzle table names ──────────────────────────────
function getTableName(table: unknown): string {
  if (!table || (typeof table !== "object" && typeof table !== "function")) return "";
  const nameSymbol = Object.getOwnPropertySymbols(table).find(
    (s) => s.toString() === "Symbol(drizzle:Name)",
  );
  if (!nameSymbol || !(nameSymbol in table)) return "";
  const val = Reflect.get(table, nameSymbol);
  return typeof val === "string" ? val : "";
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null;
}

// ── mock data states ───────────────────────────────────────────────────
let mockVouchers: Record<string, unknown>[] = [];
let mockRedemptions: Record<string, unknown>[] = [];

// Work-order join result shape
let mockWorkOrderJoin: { driverName: string; vehiclePlate: string; destinationName: string }[] = [];

// ── mock audit service ─────────────────────────────────────────────────
const mockAuditLog = mock((_tx: unknown, _input: unknown) => Promise.resolve());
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
      from: () => chain,
      innerJoin: () => chain,
      where: () => chain,
      orderBy: () => chain,
      limit: () => Promise.resolve(getResults()),
      // eslint-disable-next-line unicorn/no-thenable
      then: (resolve: (val: Record<string, unknown>[]) => void) => resolve(getResults()),
      for: () => ({
        // eslint-disable-next-line unicorn/no-thenable
        then: (resolve: (val: Record<string, unknown>[]) => void) => resolve(getResults()),
      }),
    };
    return chain;
  };

  const selectMock = () => ({
    from: (table: unknown) => {
      return getTableName(table) === "work_orders"
        ? buildSelectChain(() => mockWorkOrderJoin)
        : buildSelectChain(() => mockVouchers);
    },
  });

  const updateMock = () => ({
    set: (values: Record<string, unknown>) => ({
      where: () => {
        if (mockVouchers[0]) {
          mockVouchers[0] = { ...mockVouchers[0], ...values };
        }
        return Promise.resolve();
      },
    }),
  });

  const insertMock = () => ({
    values: (values: Record<string, unknown>) => {
      mockRedemptions.push(values);
      return Promise.resolve();
    },
  });

  type DbMockInterface = {
    select: typeof selectMock;
    update: typeof updateMock;
    insert: typeof insertMock;
    transaction: <T>(cb: (tx: DbMockInterface) => Promise<T>) => Promise<T>;
  };

  const dbMock: DbMockInterface = {
    select: selectMock,
    update: updateMock,
    insert: insertMock,
    transaction: async <T>(cb: (tx: DbMockInterface) => Promise<T>): Promise<T> => cb(dbMock),
  };

  return { db: dbMock };
});

// ── Stable UUID used as voucher id in all tests ────────────────────────
const VOUCHER_UUID = "f47ac10b-58cc-4372-a567-0e02b2c3d479";

// ── Import service & handler after mocks are fully defined ──────────────
const { voucherRedeemService } = await import("./voucher-redeem.service");
const { renderVoucherRedemptionHtml } = await import("./voucher-redeem-html");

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
    const auditArgs = call[1];

    if (!isRecord(auditArgs)) {
      throw new Error("Expected auditArgs to be a Record");
    }

    expect(auditArgs.action).toBe("redeem_voucher");
    expect(auditArgs.userId).toBeNull();
    expect(auditArgs.beforeState).toEqual({ id: VOUCHER_UUID, status: "active" });

    if (isRecord(auditArgs.afterState)) {
      expect(auditArgs.afterState.status).toBe("redeemed");
    } else {
      expect().fail("afterState is not a record");
    }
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

  it("escapes special HTML characters in driver, vehicle, and destination fields to prevent XSS", async () => {
    mockVouchers = [makeVoucher({ amount: "500000.00" })];
    mockWorkOrderJoin = [
      {
        driverName: "<script>alert('driver')</script>",
        vehiclePlate: 'B 9898 "AKK"',
        destinationName: "Ciawi & Cianjur",
      },
    ];

    const res = await voucherRedeemService({
      voucherId: VOUCHER_UUID,
      token: "valid-token",
      ipAddress: "192.168.1.1",
    });

    expect(res.html).toContain("Pencairan Berhasil");
    expect(res.html).not.toContain("<script>alert('driver')</script>");
    expect(res.html).toContain("&lt;script&gt;alert(&#x27;driver&#x27;)&lt;/script&gt;");
    expect(res.html).not.toContain('B 9898 "AKK"');
    expect(res.html).toContain("B 9898 &quot;AKK&quot;");
    expect(res.html).not.toContain("Ciawi & Cianjur");
    expect(res.html).toContain("Ciawi &amp; Cianjur");
  });
});

describe("renderVoucherRedemptionHtml", () => {
  it("escapes all dynamic fields to prevent XSS on success state", () => {
    const html = renderVoucherRedemptionHtml({
      success: true,
      message: "<script>alert('msg')</script>",
      amount: "<script>alert('amount')</script>",
      driverName: "<script>alert('driver')</script>",
      vehiclePlate: "<script>alert('plate')</script>",
      destinationName: "<script>alert('dest')</script>",
      timestamp: "<script>alert('time')</script>",
    });

    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;alert(&#x27;msg&#x27;)&lt;/script&gt;");
    expect(html).toContain("&lt;script&gt;alert(&#x27;amount&#x27;)&lt;/script&gt;");
    expect(html).toContain("&lt;script&gt;alert(&#x27;driver&#x27;)&lt;/script&gt;");
    expect(html).toContain("&lt;script&gt;alert(&#x27;plate&#x27;)&lt;/script&gt;");
    expect(html).toContain("&lt;script&gt;alert(&#x27;dest&#x27;)&lt;/script&gt;");
    expect(html).toContain("&lt;script&gt;alert(&#x27;time&#x27;)&lt;/script&gt;");
  });

  it("escapes all dynamic fields to prevent XSS on error state", () => {
    const html = renderVoucherRedemptionHtml({
      success: false,
      message: "<script>alert('msg')</script>",
      code: "<script>alert('code')</script>",
    });

    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;alert(&#x27;msg&#x27;)&lt;/script&gt;");
    expect(html).toContain("&lt;script&gt;alert(&#x27;code&#x27;)&lt;/script&gt;");
  });
});
