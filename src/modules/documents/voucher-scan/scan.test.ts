import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NotFoundError } from "@/lib/errors";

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

describe("voucherScanService", () => {
  beforeEach(() => {
    mockVoucherScanJoin = [];
    mockVerifyQrToken.mockClear();
  });

  it("resolves active voucher successfully", async () => {
    mockVoucherScanJoin = [
      {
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
      },
    ];

    const result = await voucherScanService("valid-token");
    expect(result.voucher_id).toBe("voucher-uuid");
    expect(result.status).toBe("active");
    expect(result.driver_name).toBe("Dadan Mukthar");
    expect(result.amount).toBe(500000);
  });

  it("resolves redeemed voucher successfully (AC-29.10)", async () => {
    mockVoucherScanJoin = [
      {
        id: "voucher-uuid",
        type: "primary",
        status: "redeemed",
        amount: "500000.00",
        qrToken: "valid-token",
        driverName: "Dadan Mukthar",
        vehiclePlate: "B 9898 AKK",
        originLocationName: "Bogor",
        destinationLocationName: "Cimanggis",
        printedAt: new Date("2026-06-03T09:15:00.000Z"),
      },
    ];

    const result = await voucherScanService("valid-token");
    expect(result.status).toBe("redeemed");
  });

  it("throws NotFoundError if token cannot be verified", async () => {
    await expect(voucherScanService("invalid-token")).rejects.toThrow(NotFoundError);
  });

  it("throws NotFoundError if voucher is not found in database", async () => {
    mockVoucherScanJoin = [];
    await expect(voucherScanService("valid-token")).rejects.toThrow(NotFoundError);
  });

  it("throws NotFoundError if status is invalidated", async () => {
    mockVoucherScanJoin = [
      {
        id: "voucher-uuid",
        type: "primary",
        status: "invalidated",
        amount: "500000.00",
        qrToken: "valid-token",
        driverName: "Dadan Mukthar",
        vehiclePlate: "B 9898 AKK",
        originLocationName: "Bogor",
        destinationLocationName: "Cimanggis",
        printedAt: new Date("2026-06-03T09:15:00.000Z"),
      },
    ];
    await expect(voucherScanService("valid-token")).rejects.toThrow(NotFoundError);
  });

  it("throws NotFoundError if token does not match current db token (stale)", async () => {
    mockVoucherScanJoin = [
      {
        id: "voucher-uuid",
        type: "primary",
        status: "active",
        amount: "500000.00",
        qrToken: "different-token-stale",
        driverName: "Dadan Mukthar",
        vehiclePlate: "B 9898 AKK",
        originLocationName: "Bogor",
        destinationLocationName: "Cimanggis",
        printedAt: new Date("2026-06-03T09:15:00.000Z"),
      },
    ];
    await expect(voucherScanService("valid-token")).rejects.toThrow(NotFoundError);
  });
});
