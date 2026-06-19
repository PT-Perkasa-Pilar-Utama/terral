import { describe, it, expect, beforeEach, mock, spyOn, afterEach } from "bun:test";
import { NotFoundError, ConflictError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";

// ── Mock QR Signer ────────────────────────────────────────────────────
mock.module("@/lib/qr", () => ({
  signQrToken: mock(async ({ voucherId, nonce }: { voucherId: string; nonce: string }) => {
    return `v1.${voucherId}.${nonce}.mocked-sig`;
  }),
}));

// ── Mock Audit Log ───────────────────────────────────────────────────
const mockAuditLog = mock(async (_tx: unknown, _input: unknown) => {});
let auditSpy: ReturnType<typeof spyOn> | null = null;

// ── Mock DB client ────────────────────────────────────────────────────
let mockDbResult: Record<string, unknown>[] = [];
let mockVoucherInserted: Record<string, unknown> | null = null;
let mockVoucherInvalidated: string | null = null;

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

mock.module("@/db/client", () => {
  const chainMock: Record<string, unknown> = {
    select: () => chainMock,
    from: (table: unknown) => {
      chainMock.tableName = getTableName(table);
      return chainMock;
    },
    innerJoin: () => chainMock,
    leftJoin: () => chainMock,
    where: () => chainMock,
    limit: () => chainMock,
    for: () => chainMock,
    tableName: "",
    // eslint-disable-next-line unicorn/no-thenable
    then: (resolve: (val: unknown) => void) => {
      if (chainMock.tableName === "vouchers") {
        return resolve(mockDbResult);
      }
      if (chainMock.tableName === "work_orders") {
        return resolve([mockWorkOrderResult]);
      }
      return resolve([]);
    },
    update: (table: unknown) => {
      const tableName = getTableName(table);
      return {
        set: (values: Record<string, unknown>) => {
          return {
            where: () => {
              if (tableName === "vouchers" && values.status === "invalidated") {
                mockVoucherInvalidated = "invalidated";
              }
              if (tableName === "vouchers" && values.reprintCount !== undefined) {
                mockVoucherReprintCountUpdated = values.reprintCount as number;
              }
              return Promise.resolve();
            },
          };
        },
      };
    },
    insert: (table: unknown) => {
      const tableName = getTableName(table);
      return {
        values: (val: Record<string, unknown>) => {
          if (tableName === "vouchers") {
            mockVoucherInserted = val;
          }
          return {
            returning: () => Promise.resolve([val]),
          };
        },
      };
    },
  };

  return {
    db: {
      ...chainMock,
      transaction: (fn: (tx: unknown) => unknown) => fn(chainMock),
    },
  };
});

// Import service after mocking
const { voucherReprintService } = await import("./voucher-reprint.service");

// ── Sample Data ───────────────────────────────────────────────────────
const MOCK_VOUCHER = {
  id: "voucher-primary-uuid",
  workOrderId: "wo-uuid-1",
  type: "primary",
  amount: "500000.00",
  qrToken: "v1.old-token",
  status: "active",
  reprintCount: 0,
  issuedBy: "user-1",
  issuedAt: new Date(),
  invalidatedAt: null,
  redeemedAt: null,
};

let mockWorkOrderResult: Record<string, unknown> = {
  id: "wo-uuid-1",
  workOrderNumber: "260622-0001",
  status: "ongoing",
  travelAllowanceAmount: "500000.00",
  customer: { id: "cust-1", code: "C1", name: "Cust 1" },
  originLocation: { id: "loc-1", name: "Origin" },
  destinationLocation: { id: "loc-2", name: "Dest" },
  vehicle: { id: "veh-1", plateNumber: "B1234" },
  driver: { id: "drv-1", name: "Driver" },
};

let mockVoucherReprintCountUpdated: number | null = null;

describe("voucherReprintService", () => {
  beforeEach(() => {
    mockDbResult = [];
    mockWorkOrderResult = {
      id: "wo-uuid-1",
      workOrderNumber: "260622-0001",
      status: "ongoing",
      travelAllowanceAmount: "500000.00",
      customer: { id: "cust-1", code: "C1", name: "Cust 1" },
      originLocation: { id: "loc-1", name: "Origin" },
      destinationLocation: { id: "loc-2", name: "Dest" },
      vehicle: { id: "veh-1", plateNumber: "B1234" },
      driver: { id: "drv-1", name: "Driver" },
    };
    mockVoucherInserted = null;
    mockVoucherInvalidated = null;
    mockVoucherReprintCountUpdated = null;
    mockAuditLog.mockClear();
    auditSpy = spyOn(auditService, "log").mockImplementation(mockAuditLog);
  });

  afterEach(() => {
    if (auditSpy) {
      auditSpy.mockRestore();
    }
  });

  it("throws NotFoundError if voucher does not exist", async () => {
    mockDbResult = [];
    const promise = voucherReprintService({
      voucherId: "non-existent",
      actorId: "actor-uuid",
      ipAddress: "127.0.0.1",
    });
    await expect(promise).rejects.toThrow(NotFoundError);
  });

  it("throws NotFoundError if voucher type is not primary", async () => {
    mockDbResult = [
      {
        ...MOCK_VOUCHER,
        type: "additional",
      },
    ];
    const promise = voucherReprintService({
      voucherId: "voucher-primary-uuid",
      actorId: "actor-uuid",
      ipAddress: "127.0.0.1",
    });
    await expect(promise).rejects.toThrow(NotFoundError);
  });

  it("throws ConflictError VOUCHER_NOT_REDEEMABLE if status is not active", async () => {
    mockDbResult = [
      {
        ...MOCK_VOUCHER,
        status: "redeemed",
      },
    ];
    const promise = voucherReprintService({
      voucherId: "voucher-primary-uuid",
      actorId: "actor-uuid",
      ipAddress: "127.0.0.1",
    });
    await expect(promise).rejects.toThrow(
      new ConflictError("VOUCHER_NOT_REDEEMABLE", "Voucher tidak dapat dicetak ulang"),
    );
  });

  it("simple reprint (same nominal): updates existing voucher reprintCount and retains QR code", async () => {
    mockDbResult = [MOCK_VOUCHER];
    mockWorkOrderResult.travelAllowanceAmount = "500000.00"; // same as MOCK_VOUCHER

    const result = await voucherReprintService({
      voucherId: "voucher-primary-uuid",
      actorId: "actor-uuid",
      ipAddress: "192.168.1.1",
    });

    expect(result.success).toBe(true);
    expect(result.data.voucher_id).toBe("voucher-primary-uuid");
    expect(result.data.status).toBe("active");
    expect(result.data.reprint_count).toBe(1);
    expect(result.data.print_url).toBe(`/print/vouchers/voucher-primary-uuid`);

    expect(mockVoucherInvalidated).toBeNull();
    expect(mockVoucherInserted).toBeNull();
    expect(mockVoucherReprintCountUpdated).toBe(1);

    expect(mockAuditLog).toHaveBeenCalledTimes(1);
    const auditCallArgs = mockAuditLog.mock.calls[0]![1] as {
      userId: string;
      module: string;
      entityType: string;
      action: string;
      beforeState: Record<string, unknown>;
      afterState: Record<string, unknown>;
      ipAddress: string;
    };
    expect(auditCallArgs.userId).toBe("actor-uuid");
    expect(auditCallArgs.module).toBe("documents");
    expect(auditCallArgs.entityType).toBe("voucher");
    expect(auditCallArgs.action).toBe("reprint_voucher");
    expect(auditCallArgs.beforeState.id).toBe("voucher-primary-uuid");
    expect(auditCallArgs.beforeState.status).toBe("active");
    expect(auditCallArgs.beforeState.qr_token).toBe("v1.old-token");
    expect(auditCallArgs.beforeState.reprintCount).toBeUndefined();
    expect(auditCallArgs.afterState.id).toBe("voucher-primary-uuid");
    expect(auditCallArgs.afterState.status).toBe("active");
    expect(auditCallArgs.afterState.qr_token).toBe("v1.old-token");
    expect(auditCallArgs.afterState.reprint_count).toBe(1);
    expect(auditCallArgs.ipAddress).toBe("192.168.1.1");
  });

  it("nominal changed reprint: invalidates old voucher, issues new voucher with fresh QR code", async () => {
    mockDbResult = [MOCK_VOUCHER];
    mockWorkOrderResult.travelAllowanceAmount = "600000.00"; // changed

    const result = await voucherReprintService({
      voucherId: "voucher-primary-uuid",
      actorId: "actor-uuid",
      ipAddress: "192.168.1.1",
    });

    expect(result.success).toBe(true);
    expect(result.data.status).toBe("active");
    expect(result.data.reprint_count).toBe(1);
    expect(result.data.voucher_id).not.toBe("voucher-primary-uuid");
    expect(result.data.print_url).toBe(`/print/vouchers/${result.data.voucher_id}`);

    expect(mockVoucherInvalidated).toBe("invalidated");
    expect(mockVoucherInserted).not.toBeNull();
    expect(mockVoucherInserted?.workOrderId).toBe("wo-uuid-1");
    expect(mockVoucherInserted?.type).toBe("primary");
    expect(mockVoucherInserted?.amount).toBe("600000.00");
    expect(mockVoucherInserted?.status).toBe("active");
    expect(mockVoucherInserted?.reprintCount).toBe(1);
    expect(mockVoucherInserted?.issuedBy).toBe("actor-uuid");

    expect(mockVoucherInserted?.qrToken).toBeDefined();
    const token = mockVoucherInserted?.qrToken as string;
    expect(token.startsWith("v1.")).toBe(true);

    expect(mockAuditLog).toHaveBeenCalledTimes(1);
    const auditCallArgs = mockAuditLog.mock.calls[0]![1] as {
      userId: string;
      module: string;
      entityType: string;
      action: string;
      beforeState: Record<string, unknown>;
      afterState: Record<string, unknown>;
      ipAddress: string;
    };
    expect(auditCallArgs.userId).toBe("actor-uuid");
    expect(auditCallArgs.module).toBe("documents");
    expect(auditCallArgs.entityType).toBe("voucher");
    expect(auditCallArgs.action).toBe("reprint_voucher");
    expect(auditCallArgs.beforeState.id).toBe("voucher-primary-uuid");
    expect(auditCallArgs.beforeState.status).toBe("active");
    expect(auditCallArgs.beforeState.qr_token).toBe("v1.old-token");
    expect(auditCallArgs.beforeState.reprintCount).toBeUndefined();
    expect(auditCallArgs.afterState.id).toBe(result.data.voucher_id);
    expect(auditCallArgs.afterState.status).toBe("active");
    expect(auditCallArgs.afterState.qr_token).toBe(token);
    expect(auditCallArgs.afterState.reprint_count).toBe(1);
    expect(auditCallArgs.ipAddress).toBe("192.168.1.1");
  });
});
