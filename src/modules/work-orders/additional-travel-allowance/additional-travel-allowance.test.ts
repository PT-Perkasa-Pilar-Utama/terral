import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NotFoundError, ConflictError } from "@/lib/errors";
import type { WorkOrderDetailRepositoryRow } from "../work-orders.repository";

// ── Mock QR Signer ────────────────────────────────────────────────────
// mock.module() is process-global (see scripts/test-preload.ts), so this
// module must not rely on the real @/lib/qr surviving whatever other test
// file happened to load earlier in the process.
mock.module("@/lib/qr", () => ({
  signQrToken: mock(async ({ voucherId, nonce }: { voucherId: string; nonce: string }) => {
    return `v1.${voucherId}.${nonce}.mocked-sig`;
  }),
  verifyQrToken: mock(async () => ({ voucherId: "voucher-uuid", nonce: "nonce" })),
  newNonce: mock(() => "mocked-nonce"),
}));

// ── Mock Audit Log ───────────────────────────────────────────────────
const mockAuditLog = mock(async (_tx: unknown, _input: unknown) => {});
mock.module("@/modules/audit/audit.service", () => ({
  auditService: {
    log: mockAuditLog,
  },
}));

// ── Mock DB client ────────────────────────────────────────────────────
let mockDbResult: Record<string, unknown>[] = [];
let mockVoucherInserted: Record<string, unknown> | null = null;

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
    tableName: "",
    // eslint-disable-next-line unicorn/no-thenable
    then: (resolve: (val: unknown) => void) => {
      // If the query is on work_orders, return our mockDbResult.
      // Otherwise, return empty or do not intercept if possible,
      // but since mock.module is global, we should check tableName
      if (chainMock.tableName === "work_orders") {
        return resolve(mockDbResult);
      }
      return resolve([]);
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
const { additionalTravelAllowanceService } = await import("./additional-travel-allowance.service");

// ── Sample Data ───────────────────────────────────────────────────────
const MOCK_WO: WorkOrderDetailRepositoryRow = {
  id: "wo-uuid-1",
  workOrderNumber: "260110-0017",
  displayNumber: null,
  status: "ongoing",
  orderDate: "2026-01-10",
  orderType: "trucking_material",
  deliveryNoteNumber: "2600018",
  deliveryOrderNumber: "260006",
  vehicleType: "internal",
  hasTravelAllowance: true,
  travelAllowanceAmount: "500000.00",
  createdAt: new Date(),
  updatedAt: null,
  submittedAt: null,
  completedAt: null,
  customer: { id: "cust-1", code: "PBI", name: "PT PBI" },
  material: { id: "mat-1", code: "SCR", name: "Screening" },
  originLocation: { id: "loc-1", name: "Ciamis" },
  destinationLocation: { id: "loc-2", name: "Cianjur" },
  vehicle: { id: "veh-1", plateNumber: "B 9898 AKK" },
  driver: { id: "drv-1", name: "Yusuf" },
  primaryVoucher: {
    id: "voucher-primary-uuid",
    status: "redeemed",
    reprintCount: 0,
    qrToken: "mock-token",
    issuedAt: new Date(),
    redeemedAt: new Date(),
  },
  additionalVoucher: null,
  volume: null,
};

describe("additionalTravelAllowanceService", () => {
  beforeEach(() => {
    mockDbResult = [];
    mockVoucherInserted = null;
    mockAuditLog.mockClear();
  });

  it("throws NotFoundError if work order does not exist", async () => {
    mockDbResult = [];
    const promise = additionalTravelAllowanceService({
      workOrderId: "invalid-uuid",
      amount: 100000,
      actorId: "actor-uuid",
      ipAddress: "127.0.0.1",
    });
    await expect(promise).rejects.toThrow(NotFoundError);
  });

  it("throws ConflictError PRIMARY_VOUCHER_NOT_REDEEMED if primary voucher is not redeemed", async () => {
    mockDbResult = [
      {
        ...MOCK_WO,
        primaryVoucher: {
          id: "voucher-primary-uuid",
          status: "active",
          reprintCount: 0,
          qrToken: "mock-token",
          issuedAt: new Date(),
        },
      },
    ];

    const promise = additionalTravelAllowanceService({
      workOrderId: "wo-uuid-1",
      amount: 100000,
      actorId: "actor-uuid",
      ipAddress: "127.0.0.1",
    });
    await expect(promise).rejects.toThrow(
      new ConflictError("PRIMARY_VOUCHER_NOT_REDEEMED", "Uang jalan dimuka belum dicairkan"),
    );
  });

  it("throws ConflictError ADDITIONAL_VOUCHER_EXISTS if non-invalidated additional voucher already exists", async () => {
    mockDbResult = [
      {
        ...MOCK_WO,
        additionalVoucher: {
          id: "voucher-additional-uuid",
          status: "active",
          amount: "100000.00",
          issuedAt: new Date(),
        },
      },
    ];

    const promise = additionalTravelAllowanceService({
      workOrderId: "wo-uuid-1",
      amount: 100000,
      actorId: "actor-uuid",
      ipAddress: "127.0.0.1",
    });
    await expect(promise).rejects.toThrow(
      new ConflictError(
        "ADDITIONAL_VOUCHER_EXISTS",
        "Voucher tambahan non-invalidated sudah ada untuk SPK ini",
      ),
    );
  });

  it("issues additional voucher, updates totals, and logs audit successfully", async () => {
    mockDbResult = [MOCK_WO];

    const result = await additionalTravelAllowanceService({
      workOrderId: "wo-uuid-1",
      amount: 150000,
      actorId: "actor-uuid",
      ipAddress: "192.168.1.1",
    });

    expect(result.id).toBe("wo-uuid-1");
    expect(result.additional_travel_allowance_amount).toBe(150000);
    expect(result.total_travel_allowance_amount).toBe(650000); // 500k primary + 150k additional

    expect(mockVoucherInserted).not.toBeNull();
    expect(mockVoucherInserted?.workOrderId).toBe("wo-uuid-1");
    expect(mockVoucherInserted?.type).toBe("additional");
    expect(mockVoucherInserted?.amount).toBe("150000.00");
    expect(mockVoucherInserted?.status).toBe("active");
    expect(mockVoucherInserted?.driverId).toBe("drv-1");
    const token = mockVoucherInserted?.qrToken as string;
    expect(token.startsWith("v1.")).toBe(true);

    expect(mockAuditLog).toHaveBeenCalledTimes(2);
    const auditCallArgs1 = mockAuditLog.mock.calls[0]![1] as {
      userId: string;
      module: string;
      entityType: string;
      action: string;
      beforeState: unknown;
      afterState: Record<string, unknown>;
      ipAddress: string;
    };
    expect(auditCallArgs1.userId).toBe("actor-uuid");
    expect(auditCallArgs1.module).toBe("work_orders");
    expect(auditCallArgs1.entityType).toBe("voucher");
    expect(auditCallArgs1.action).toBe("add_additional_allowance");
    expect(auditCallArgs1.beforeState).toBeNull();
    expect(auditCallArgs1.afterState.type).toBe("additional");
    expect(auditCallArgs1.afterState.amount).toBe("150000.00");
    expect(auditCallArgs1.ipAddress).toBe("192.168.1.1");

    const auditCallArgs2 = mockAuditLog.mock.calls[1]![1] as {
      userId: string;
      module: string;
      entityType: string;
      action: string;
      beforeState: Record<string, unknown>;
      afterState: Record<string, unknown>;
      ipAddress: string;
    };
    expect(auditCallArgs2.userId).toBe("actor-uuid");
    expect(auditCallArgs2.module).toBe("work_orders");
    expect(auditCallArgs2.entityType).toBe("work_order");
    expect(auditCallArgs2.action).toBe("update");
    expect(auditCallArgs2.beforeState).toEqual({ additional_travel_allowance_amount: "0.00" });
    expect(auditCallArgs2.afterState).toEqual({ additional_travel_allowance_amount: "150000.00" });
    expect(auditCallArgs2.ipAddress).toBe("192.168.1.1");
  });
});
