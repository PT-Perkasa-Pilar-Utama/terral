import { describe, it, expect, beforeEach, mock } from "bun:test";
import { ConflictError, NotFoundError, RateLimitedError } from "@/lib/errors";
import { redisMock, resetRedisMock } from "@/test-utils/redis-mock";

// Mock data state
let mockVoucherScanJoin: Record<string, unknown>[] = [];

// Mock verifyQrToken helper
const mockVerifyQrToken = mock((token: string) => {
  if (token === "valid-token") {
    return Promise.resolve({ voucherId: "voucher-uuid", nonce: "nonce-1" });
  }
  return Promise.resolve(null);
});

// mock.module() is process-global (see scripts/test-preload.ts) — keep
// signQrToken/newNonce present so a later file that imports the real
// @/lib/qr doesn't inherit a module with those exports missing.
mock.module("@/lib/qr", () => ({
  verifyQrToken: mockVerifyQrToken,
  signQrToken: mock(async ({ voucherId, nonce }: { voucherId: string; nonce: string }) => {
    return `v1.${voucherId}.${nonce}.mocked-sig`;
  }),
  newNonce: mock(() => "mocked-nonce"),
}));

// Mock db client select chain
mock.module("@/db/client", () => {
  const buildSelectChain = (getResults: () => Record<string, unknown>[]) => {
    const chain: Record<string, unknown> = {
      from: () => chain,
      innerJoin: () => chain,
      where: () => chain,
      limit: () => Promise.resolve(getResults()),
      // eslint-disable-next-line unicorn/no-thenable
      then: (resolve: (val: Record<string, unknown>[]) => void) => resolve(getResults()),
    };
    return chain;
  };

  const selectMock = () => buildSelectChain(() => mockVoucherScanJoin);

  return {
    db: {
      select: selectMock,
    },
  };
});

// Import service after mocking
const { voucherScanService } = await import("./scan.service");

const MANUAL_VOUCHER_ID = "c7a1f9e2-1111-4111-8111-111111111111";

function makeScanRow(overrides: Partial<Record<string, unknown>> = {}): Record<string, unknown> {
  return {
    id: "voucher-uuid",
    type: "primary",
    status: "active",
    amount: "500000.00",
    qrToken: "valid-token",
    driverName: "Dadan Mukthar",
    vehiclePlate: "B 9898 AKK",
    originLocationName: "Bogor",
    destinationLocationName: "Cimanggis",
    printedAt: new Date("2026-06-03T09:15:00.000Z"),
    ...overrides,
  };
}

describe("voucherScanService", () => {
  beforeEach(() => {
    mockVoucherScanJoin = [];
    mockVerifyQrToken.mockClear();
    resetRedisMock();
  });

  it("resolves active voucher successfully", async () => {
    mockVoucherScanJoin = [makeScanRow()];

    const result = await voucherScanService("valid-token", "cashier-1");
    expect(result.voucher_id).toBe("voucher-uuid");
    expect(result.status).toBe("active");
    expect(result.driver_name).toBe("Dadan Mukthar");
    expect(result.amount).toBe(500000);
  });

  it("resolves redeemed voucher successfully (AC-29.10)", async () => {
    mockVoucherScanJoin = [makeScanRow({ status: "redeemed" })];

    const result = await voucherScanService("valid-token", "cashier-1");
    expect(result.status).toBe("redeemed");
  });

  it("throws NotFoundError if token cannot be verified", async () => {
    await expect(voucherScanService("invalid-token", "cashier-1")).rejects.toThrow(NotFoundError);
  });

  it("throws NotFoundError if voucher is not found in database", async () => {
    mockVoucherScanJoin = [];
    await expect(voucherScanService("valid-token", "cashier-1")).rejects.toThrow(NotFoundError);
  });

  it("throws NotFoundError if status is invalidated", async () => {
    mockVoucherScanJoin = [makeScanRow({ status: "invalidated" })];
    await expect(voucherScanService("valid-token", "cashier-1")).rejects.toThrow(NotFoundError);
  });

  it("throws NotFoundError if token does not match current db token (stale)", async () => {
    mockVoucherScanJoin = [makeScanRow({ qrToken: "different-token-stale" })];
    await expect(voucherScanService("valid-token", "cashier-1")).rejects.toThrow(NotFoundError);
  });

  describe("manual 8-character voucher code lookup", () => {
    it("resolves active voucher by 8-char code without calling verifyQrToken", async () => {
      mockVoucherScanJoin = [makeScanRow({ id: MANUAL_VOUCHER_ID })];

      const result = await voucherScanService("C7A1F9E2", "cashier-1");
      expect(mockVerifyQrToken).not.toHaveBeenCalled();
      expect(result.voucher_id).toBe(MANUAL_VOUCHER_ID);
      expect(result.status).toBe("active");
      expect(result.amount).toBe(500000);
    });

    it("throws NotFoundError when manual code matches no active vouchers", async () => {
      mockVoucherScanJoin = [];
      await expect(voucherScanService("c7a1f9e2", "cashier-1")).rejects.toThrow(NotFoundError);
      expect(mockVerifyQrToken).not.toHaveBeenCalled();
    });

    it("throws ConflictError on 8-char code prefix collision (>1 active voucher)", async () => {
      mockVoucherScanJoin = [
        makeScanRow({ id: MANUAL_VOUCHER_ID }),
        makeScanRow({ id: "c7a1f9e2-2222-4222-8222-222222222222" }),
      ];

      await expect(voucherScanService("c7a1f9e2", "cashier-1")).rejects.toThrow(ConflictError);
    });

    it("enforces rate limit on manual code lookups per cashier", async () => {
      redisMock.incr.mockResolvedValue(11);
      redisMock.ttl.mockResolvedValue(45);

      await expect(voucherScanService("c7a1f9e2", "cashier-1")).rejects.toThrow(RateLimitedError);
    });

    it("fails open when Redis is unreachable during manual code lookup", async () => {
      redisMock.incr.mockRejectedValue(new Error("Redis connection refused"));
      mockVoucherScanJoin = [makeScanRow({ id: MANUAL_VOUCHER_ID })];

      const result = await voucherScanService("c7a1f9e2", "cashier-1");
      expect(result.voucher_id).toBe(MANUAL_VOUCHER_ID);
    });
  });
});
