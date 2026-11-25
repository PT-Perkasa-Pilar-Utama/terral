import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NextRequest } from "next/server";
import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import type { AuthUser } from "@/middleware/auth";
import { voucherRedemptionsListRequestSchema } from "./list.schema";

const pgDialect = new PgDialect();
const capturedWhereClauses: SQL[] = [];

let mockRedemptionRows: Record<string, unknown>[] = [];
let mockTotalsRow: Record<string, unknown> = { count: 0, sum: null };
let mockAdditionalVouchers: Record<string, unknown>[] = [];

mock.module("@/db/client", () => {
  const buildSelectChain = (getResults: () => Record<string, unknown>[]) => {
    const chain: Record<string, unknown> = {
      from: () => chain,
      innerJoin: () => chain,
      leftJoin: () => chain,
      where: (clause: SQL) => {
        capturedWhereClauses.push(clause);
        return chain;
      },
      orderBy: () => chain,
      limit: () => chain,
      offset: () => Promise.resolve(getResults()),
      // eslint-disable-next-line unicorn/no-thenable
      then: (resolve: (val: Record<string, unknown>[]) => void) => resolve(getResults()),
    };
    return chain;
  };

  const selectMock = (fields: Record<string, unknown>) => {
    if (fields && (fields.count !== undefined || fields.sum !== undefined)) {
      return buildSelectChain(() => [mockTotalsRow]);
    }
    if (fields && fields.issuedAt !== undefined && fields.workOrderNumber === undefined) {
      return buildSelectChain(() => mockAdditionalVouchers);
    }
    return buildSelectChain(() => mockRedemptionRows);
  };

  return {
    db: {
      select: selectMock,
    },
  };
});

// Import service and handler after mocks are defined
const { listVoucherRedemptionsService } = await import("./list.service");
const { listVoucherRedemptionsHandler } = await import("./list.handler");

const cashierUser: AuthUser = {
  id: "00000000-0000-4000-8000-000000000001",
  role: "cashier",
  jti: "jti-cashier-1",
};

describe("listVoucherRedemptionsService", () => {
  beforeEach(() => {
    mockRedemptionRows = [];
    mockTotalsRow = { count: 0, sum: null };
    mockAdditionalVouchers = [];
    capturedWhereClauses.length = 0;
  });

  it("returns paginated redemption list and totals successfully", async () => {
    mockTotalsRow = { count: 2, sum: "750000.00" };
    mockRedemptionRows = [
      {
        id: "v-1",
        workOrderId: "wo-1",
        type: "primary",
        amount: "500000.00",
        status: "redeemed",
        issuedAt: new Date("2026-06-01T08:00:00Z"),
        redeemedAt: new Date("2026-06-01T10:00:00Z"),
        workOrderNumber: "260601-0001",
        receivedByName: "Driver A",
        redeemedByName: "Cashier X",
      },
      {
        id: "v-2",
        workOrderId: "wo-1",
        type: "additional",
        amount: "250000.00",
        status: "redeemed",
        issuedAt: new Date("2026-06-01T09:00:00Z"),
        redeemedAt: new Date("2026-06-01T11:00:00Z"),
        workOrderNumber: "260601-0001",
        receivedByName: "Driver B (Joko)",
        redeemedByName: "Cashier X",
      },
    ];

    mockAdditionalVouchers = [
      {
        id: "v-2",
        workOrderId: "wo-1",
        issuedAt: new Date("2026-06-01T09:00:00Z"),
      },
    ];

    const result = await listVoucherRedemptionsService({
      page: 1,
      limit: 20,
      date_field: "redeemed_at",
    });

    expect(result.totals.total_redemptions_count).toBe(2);
    expect(result.totals.total_redeemed_amount).toBe(750000);
    expect(result.items.length).toBe(2);

    expect(result.items[0]?.voucher_number).toBe("VCH-260601-0001");
    expect(result.items[0]?.received_by_name).toBe("Driver A");
    expect(result.items[1]?.voucher_number).toBe("VCH-260601-0001-T1");
    expect(result.items[1]?.received_by_name).toBe("Driver B (Joko)");
  });

  describe("Date-Type Filter (BE-CR-25)", () => {
    it("defaults date_field to redeemed_at and rejects unsupported values", () => {
      const defaulted = voucherRedemptionsListRequestSchema.safeParse({});
      expect(defaulted.success).toBe(true);
      if (defaulted.success) {
        expect(defaulted.data.date_field).toBe("redeemed_at");
      }

      const issuedParsed = voucherRedemptionsListRequestSchema.safeParse({
        date_field: "issued_at",
      });
      expect(issuedParsed.success).toBe(true);
      if (issuedParsed.success) {
        expect(issuedParsed.data.date_field).toBe("issued_at");
      }

      expect(
        voucherRedemptionsListRequestSchema.safeParse({ date_field: "printed_at" }).success,
      ).toBe(false);
      expect(
        voucherRedemptionsListRequestSchema.safeParse({ date_field: "created_at" }).success,
      ).toBe(false);
    });

    it("threads date_field=issued_at end-to-end through handler, service, list query, and count query", async () => {
      const req = new NextRequest(
        "http://localhost:3000/api/v1/documents/voucher-redemptions?q=VCH-260601&date_from=2026-06-01&date_to=2026-06-10&date_field=issued_at",
      );

      const res = await listVoucherRedemptionsHandler(req, cashierUser);
      expect(res.status).toBe(200);
      expect(capturedWhereClauses).toHaveLength(2);

      for (const clause of capturedWhereClauses) {
        const compiled = pgDialect.sqlToQuery(clause);
        expect(compiled.sql).toContain('"vouchers"."status" = $1');
        expect(compiled.sql).toContain('"vouchers"."issued_at" >=');
        expect(compiled.sql).toContain('"vouchers"."issued_at" <=');
        expect(compiled.sql).not.toContain('"vouchers"."redeemed_at"');
        expect(compiled.params).toContain("2026-06-01T00:00:00.000Z");
        expect(compiled.params).toContain("2026-06-10T23:59:59.999Z");
      }
    });

    it("defaults to redeemed_at in handler when date_field is omitted for both list and count queries", async () => {
      const req = new NextRequest(
        "http://localhost:3000/api/v1/documents/voucher-redemptions?date_from=2026-06-01&date_to=2026-06-10",
      );

      const res = await listVoucherRedemptionsHandler(req, cashierUser);
      expect(res.status).toBe(200);
      expect(capturedWhereClauses).toHaveLength(2);

      for (const clause of capturedWhereClauses) {
        const compiled = pgDialect.sqlToQuery(clause);
        expect(compiled.sql).toContain('"vouchers"."redeemed_at" >=');
        expect(compiled.sql).toContain('"vouchers"."redeemed_at" <=');
        expect(compiled.sql).not.toContain('"vouchers"."issued_at"');
      }
    });

    it("returns 400 VALIDATION_ERROR when date_field is invalid", async () => {
      const req = new NextRequest(
        "http://localhost:3000/api/v1/documents/voucher-redemptions?date_field=printed_at",
      );

      const res = await listVoucherRedemptionsHandler(req, cashierUser);
      const body = await res.json();

      expect(res.status).toBe(400);
      expect(body.error.code).toBe("VALIDATION_ERROR");
      expect(capturedWhereClauses).toHaveLength(0);
    });
  });
});
