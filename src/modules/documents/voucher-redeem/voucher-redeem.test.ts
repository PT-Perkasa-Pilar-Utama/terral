import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NotFoundError, ConflictError, RateLimitedError } from "@/lib/errors";
import { redisMock, resetRedisMock } from "@/test-utils/redis-mock";

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null;
}

// ── mock data states ───────────────────────────────────────────────────
let mockVouchers: Record<string, unknown>[] = [];
let mockRedemptions: Record<string, unknown>[] = [];

// ── mock audit service ─────────────────────────────────────────────────
const mockAuditLog = mock((_tx: unknown, _input: unknown) => Promise.resolve());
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

  const selectMock = () => {
    return buildSelectChain(() => mockVouchers);
  };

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
const ACTOR_UUID = "user-uuid-123456";

// ── Import service after mocks are fully defined ──────────────
const { voucherRedeemService } = await import("./voucher-redeem.service");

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

describe("voucherRedeemService", () => {
  beforeEach(() => {
    mockVouchers = [];
    mockRedemptions = [];
    mockAuditLog.mockClear();
    mockVerifyQrToken.mockClear();
    resetRedisMock();
  });

  it("successfully redeems active voucher via QR and records audit log with redemption_method qr", async () => {
    mockVouchers = [makeVoucher()];

    const res = await voucherRedeemService({
      voucherId: VOUCHER_UUID,
      token: "valid-token",
      ipAddress: "192.168.1.1",
      actorId: ACTOR_UUID,
    });

    expect(res.voucher_id).toBe(VOUCHER_UUID);
    expect(res.status).toBe("redeemed");
    expect(res.redeemed_at).toBeDefined();

    expect(mockVouchers[0]?.status).toBe("redeemed");
    expect(mockRedemptions.length).toBe(1);
    expect(mockRedemptions[0]?.sourceIp).toBe("192.168.1.1");
    expect(mockRedemptions[0]?.qrTokenUsed).toBe("valid-token");
    expect(mockRedemptions[0]?.redeemedBy).toBe(ACTOR_UUID);

    expect(mockAuditLog).toHaveBeenCalled();
    const call = mockAuditLog.mock.calls[0];
    if (!call) throw new Error("Expected audit log to be called");
    const auditArgs = call[1];

    if (!isRecord(auditArgs)) {
      throw new Error("Expected auditArgs to be a Record");
    }

    expect(auditArgs.action).toBe("redeem_voucher");
    expect(auditArgs.userId).toBe(ACTOR_UUID);
    expect(auditArgs.beforeState).toEqual({ id: VOUCHER_UUID, status: "active" });

    if (isRecord(auditArgs.afterState)) {
      expect(auditArgs.afterState.status).toBe("redeemed");
      expect(auditArgs.afterState.redemption_method).toBe("qr");
    } else {
      expect().fail("afterState is not a record");
    }
  });

  it("successfully redeems active voucher via 8-char manual code and records MANUAL token and audit method", async () => {
    mockVouchers = [makeVoucher()];

    const res = await voucherRedeemService({
      voucherId: VOUCHER_UUID,
      token: "F47AC10B",
      ipAddress: "10.0.0.1",
      actorId: ACTOR_UUID,
    });

    expect(res.voucher_id).toBe(VOUCHER_UUID);
    expect(res.status).toBe("redeemed");
    expect(mockVerifyQrToken).not.toHaveBeenCalled();
    expect(mockRedemptions[0]?.qrTokenUsed).toBe("MANUAL");

    const call = mockAuditLog.mock.calls[0];
    if (!call) throw new Error("Expected audit log to be called");
    const auditArgs = call[1];
    if (!isRecord(auditArgs) || !isRecord(auditArgs.afterState)) {
      throw new Error("Expected auditArgs.afterState to be a Record");
    }
    expect(auditArgs.afterState.redemption_method).toBe("manual");
  });

  it("throws ConflictError QR_INVALIDATED when manual code does not match voucher ID prefix", async () => {
    mockVouchers = [makeVoucher()];

    await expect(
      voucherRedeemService({
        voucherId: VOUCHER_UUID,
        token: "deadbeef",
        ipAddress: "127.0.0.1",
        actorId: ACTOR_UUID,
      }),
    ).rejects.toThrow(new ConflictError("QR_INVALIDATED", "VOUCHER UANG JALAN TIDAK DITEMUKAN"));
  });

  it("enforces rate limit on manual voucher redemption per cashier", async () => {
    redisMock.incr.mockResolvedValue(11);
    redisMock.ttl.mockResolvedValue(30);
    mockVouchers = [makeVoucher()];

    await expect(
      voucherRedeemService({
        voucherId: VOUCHER_UUID,
        token: "f47ac10b",
        ipAddress: "127.0.0.1",
        actorId: ACTOR_UUID,
      }),
    ).rejects.toThrow(RateLimitedError);
  });

  it("fails open when Redis is unreachable during manual redemption", async () => {
    redisMock.incr.mockRejectedValue(new Error("Redis connection refused"));
    mockVouchers = [makeVoucher()];

    const res = await voucherRedeemService({
      voucherId: VOUCHER_UUID,
      token: "f47ac10b",
      ipAddress: "127.0.0.1",
      actorId: ACTOR_UUID,
    });
    expect(res.status).toBe("redeemed");
  });

  it("throws NotFoundError VOUCHER UANG JALAN TIDAK DITEMUKAN when voucher id is not found", async () => {
    mockVouchers = [];
    await expect(
      voucherRedeemService({
        voucherId: VOUCHER_UUID,
        token: "valid-token",
        ipAddress: "127.0.0.1",
        actorId: ACTOR_UUID,
      }),
    ).rejects.toThrow(new NotFoundError("VOUCHER UANG JALAN TIDAK DITEMUKAN"));
  });

  it("throws ConflictError ALREADY_REDEEMED with VOUCHER UANG JALAN SUDAH DICAIRKAN copy when already redeemed", async () => {
    mockVouchers = [makeVoucher({ status: "redeemed" })];
    await expect(
      voucherRedeemService({
        voucherId: VOUCHER_UUID,
        token: "valid-token",
        ipAddress: "127.0.0.1",
        actorId: ACTOR_UUID,
      }),
    ).rejects.toThrow(new ConflictError("ALREADY_REDEEMED", "VOUCHER UANG JALAN SUDAH DICAIRKAN"));
  });

  it("throws ConflictError QR_INVALIDATED with VOUCHER UANG JALAN TIDAK DITEMUKAN copy when invalidated", async () => {
    mockVouchers = [makeVoucher({ status: "invalidated" })];
    await expect(
      voucherRedeemService({
        voucherId: VOUCHER_UUID,
        token: "valid-token",
        ipAddress: "127.0.0.1",
        actorId: ACTOR_UUID,
      }),
    ).rejects.toThrow(new ConflictError("QR_INVALIDATED", "VOUCHER UANG JALAN TIDAK DITEMUKAN"));
  });

  it("throws ConflictError QR_INVALIDATED with VOUCHER UANG JALAN TIDAK DITEMUKAN copy on signature mismatch", async () => {
    mockVouchers = [makeVoucher()];
    await expect(
      voucherRedeemService({
        voucherId: VOUCHER_UUID,
        token: "invalid-token",
        ipAddress: "127.0.0.1",
        actorId: ACTOR_UUID,
      }),
    ).rejects.toThrow(new ConflictError("QR_INVALIDATED", "VOUCHER UANG JALAN TIDAK DITEMUKAN"));
  });
});
