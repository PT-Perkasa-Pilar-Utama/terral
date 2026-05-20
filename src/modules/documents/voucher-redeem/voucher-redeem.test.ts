/* eslint-disable */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NotFoundError, ConflictError } from "@/lib/errors";
import { NextRequest } from "next/server";

// ── mock data states ───────────────────────────────────────────────────
let mockVouchers: any[] = [];
let mockWorkOrders: any[] = [];
let mockDrivers: any[] = [];
let mockVehicles: any[] = [];
let mockLocations: any[] = [];
let mockRedemptions: any[] = [];

// Helper to resolve Drizzle table names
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

// ── mock audit service ─────────────────────────────────────────────────
const mockAuditLog = mock((_tx: any, _input: any) => Promise.resolve());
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
    return Promise.resolve({ voucherId: "voucher-1", nonce: "nonce-1" });
  }
  return Promise.resolve(null);
});
mock.module("@/lib/qr", () => ({
  verifyQrToken: mockVerifyQrToken,
}));

// ── mock db/client (Drizzle mock builder) ──────────────────────────────
mock.module("@/db/client", () => {
  const selectMock = (_fields: any) => {
    let targetTable: any = null;
    const chain = {
      from: (table: any) => {
        targetTable = table;
        return chain;
      },
      innerJoin: (table: any, cond: any) => {
        return chain;
      },
      where: (cond: any) => {
        return chain;
      },
      orderBy: (ord: any) => {
        return chain;
      },
      limit: (n: number) => {
        return Promise.resolve(selectMockResults(targetTable));
      },
      for: (mode: string) => {
        return {
          then: (resolve: any) => resolve(selectMockResults(targetTable)),
        };
      },
    };
    return chain;
  };

  const updateMock = (table: any) => {
    return {
      set: (values: any) => {
        return {
          where: (cond: any) => {
            applyMockUpdate(values);
            return Promise.resolve();
          },
        };
      },
    };
  };

  const insertMock = (table: any) => {
    return {
      values: (values: any) => {
        applyMockInsert(values);
        return Promise.resolve();
      },
    };
  };

  const dbMock = {
    select: selectMock,
    update: updateMock,
    insert: insertMock,
    transaction: async (cb: any) => {
      const txMock = {
        select: selectMock,
        update: updateMock,
        insert: insertMock,
      };
      return cb(txMock);
    },
  };

  return {
    db: dbMock,
  };
});

// Dynamic helpers to feed mock data
let selectMockResults = (table: any) => {
  const tableName = getTableName(table);
  if (tableName === "work_orders") {
    return [
      {
        driverName: mockDrivers[0]?.name || "",
        vehiclePlate: mockVehicles[0]?.plateNumber || "",
        destinationName: mockLocations[0]?.name || "",
      },
    ];
  }
  return mockVouchers;
};

let applyMockUpdate = (values: any) => {
  if (mockVouchers[0]) {
    mockVouchers[0] = { ...mockVouchers[0], ...values };
  }
};

let applyMockInsert = (values: any) => {
  mockRedemptions.push(values);
};

// ── Import service & handler after mocks are fully defined ──────────────
const { voucherRedeemService } = await import("./voucher-redeem.service");
const { voucherRedeemHandler } = await import("./voucher-redeem.handler");

describe("voucherRedeemService", () => {
  beforeEach(() => {
    mockVouchers = [];
    mockWorkOrders = [];
    mockDrivers = [];
    mockVehicles = [];
    mockLocations = [];
    mockRedemptions = [];
    mockAuditLog.mockClear();
    mockVerifyQrToken.mockClear();
  });

  it("successfully redeems active voucher and records audit log in the transaction", async () => {
    mockVouchers = [
      {
        id: "voucher-1",
        workOrderId: "wo-1",
        type: "primary",
        amount: "500000.00",
        qrToken: "valid-token",
        status: "active",
      },
    ];
    mockWorkOrders = [
      { id: "wo-1", driverId: "d-1", vehicleId: "v-1", destinationLocationId: "l-1" },
    ];
    mockDrivers = [{ id: "d-1", name: "Yusuf" }];
    mockVehicles = [{ id: "v-1", plateNumber: "B 9898 AKK" }];
    mockLocations = [{ id: "l-1", name: "Ciawi" }];

    const res = await voucherRedeemService({
      voucherId: "voucher-1",
      token: "valid-token",
      ipAddress: "192.168.1.1",
    });

    expect(res.html).toContain("Pencairan Berhasil");
    expect(res.html).toContain("Rp. 500.000.-");
    expect(res.html).toContain("Yusuf");
    expect(res.html).toContain("B 9898 AKK");
    expect(res.html).toContain("Ciawi");

    expect(mockVouchers[0].status).toBe("redeemed");
    expect(mockRedemptions.length).toBe(1);
    expect(mockRedemptions[0].sourceIp).toBe("192.168.1.1");
    expect(mockRedemptions[0].qrTokenUsed).toBe("valid-token");

    expect(mockAuditLog).toHaveBeenCalled();
    const calls = mockAuditLog.mock.calls as any;
    expect(calls[0]).toBeDefined();
    const auditArgs = calls[0][1];
    expect(auditArgs.action).toBe("redeem_voucher");
    expect(auditArgs.userId).toBeNull();
    expect(auditArgs.beforeState).toEqual({ id: "voucher-1", status: "active" });
    expect(auditArgs.afterState?.status).toBe("redeemed");
  });

  it("throws NotFoundError when voucher id is not found", async () => {
    mockVouchers = [];
    expect(
      voucherRedeemService({
        voucherId: "unknown-voucher",
        token: "valid-token",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(NotFoundError);
  });

  it("throws ConflictError ALREADY_REDEEMED when voucher is already redeemed", async () => {
    mockVouchers = [
      {
        id: "voucher-1",
        workOrderId: "wo-1",
        type: "primary",
        amount: "500000.00",
        qrToken: "valid-token",
        status: "redeemed",
      },
    ];

    expect(
      voucherRedeemService({
        voucherId: "voucher-1",
        token: "valid-token",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(new ConflictError("ALREADY_REDEEMED", "Voucher sudah dicairkan sebelumnya."));
  });

  it("throws ConflictError QR_INVALIDATED when voucher is reprint-invalidated", async () => {
    mockVouchers = [
      {
        id: "voucher-1",
        workOrderId: "wo-1",
        type: "primary",
        amount: "500000.00",
        qrToken: "valid-token",
        status: "invalidated",
      },
    ];

    expect(
      voucherRedeemService({
        voucherId: "voucher-1",
        token: "valid-token",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(
      new ConflictError("QR_INVALIDATED", "Token QR tidak valid atau sudah kedaluwarsa."),
    );
  });

  it("throws ConflictError QR_INVALIDATED when token is mismatched or invalid signature", async () => {
    mockVouchers = [
      {
        id: "voucher-1",
        workOrderId: "wo-1",
        type: "primary",
        amount: "500000.00",
        qrToken: "valid-token",
        status: "active",
      },
    ];

    expect(
      voucherRedeemService({
        voucherId: "voucher-1",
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
    mockWorkOrders = [];
    mockDrivers = [];
    mockVehicles = [];
    mockLocations = [];
    mockRedemptions = [];
    mockAuditLog.mockClear();
    mockVerifyQrToken.mockClear();
  });

  it("returns 200 OK with beautiful success HTML page on happy path", async () => {
    mockVouchers = [
      {
        id: "voucher-1",
        workOrderId: "wo-1",
        type: "primary",
        amount: "500000.00",
        qrToken: "valid-token",
        status: "active",
      },
    ];
    mockWorkOrders = [
      { id: "wo-1", driverId: "d-1", vehicleId: "v-1", destinationLocationId: "l-1" },
    ];
    mockDrivers = [{ id: "d-1", name: "Yusuf" }];
    mockVehicles = [{ id: "v-1", plateNumber: "B 9898 AKK" }];
    mockLocations = [{ id: "l-1", name: "Ciawi" }];

    const req = new NextRequest(
      "http://localhost/api/v1/documents/vouchers/voucher-1/redeem?t=valid-token",
    );
    const res = await voucherRedeemHandler(req, {
      params: Promise.resolve({ id: "voucher-1" }),
    });

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/html; charset=utf-8");
    const html = await res.text();
    expect(html).toContain("Pencairan Berhasil");
    expect(html).toContain("Yusuf");
  });

  it("returns 409 error HTML page when token is bad", async () => {
    mockVouchers = [
      {
        id: "voucher-1",
        workOrderId: "wo-1",
        type: "primary",
        amount: "500000.00",
        qrToken: "valid-token",
        status: "active",
      },
    ];

    const req = new NextRequest(
      "http://localhost/api/v1/documents/vouchers/voucher-1/redeem?t=mismatched-token",
    );
    const res = await voucherRedeemHandler(req, {
      params: Promise.resolve({ id: "voucher-1" }),
    });

    expect(res.status).toBe(409);
    expect(res.headers.get("content-type")).toBe("text/html; charset=utf-8");
    const html = await res.text();
    expect(html).toContain("Pencairan Gagal");
    expect(html).toContain("QR_INVALIDATED");
  });
});
