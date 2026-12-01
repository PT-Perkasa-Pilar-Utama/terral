import { describe, it, expect } from "bun:test";
import { PgDialect } from "drizzle-orm/pg-core";
import { buildGlobalVoucherRedemptionWhere } from "./voucher-redemptions.queries";

const pgDialect = new PgDialect();

describe("buildGlobalVoucherRedemptionWhere", () => {
  it("always filters vouchers.status = 'redeemed'", () => {
    const query = pgDialect.sqlToQuery(buildGlobalVoucherRedemptionWhere({}));

    expect(query.sql).toBe('"vouchers"."status" = $1');
    expect(query.params).toEqual(["redeemed"]);
  });

  it("defaults date range column to vouchers.redeemed_at when dateField is omitted or null", () => {
    for (const dateField of [undefined, null, "redeemed_at"] as const) {
      const query = pgDialect.sqlToQuery(
        buildGlobalVoucherRedemptionWhere({
          dateFrom: "2026-06-01",
          dateTo: "2026-06-15",
          dateField,
        }),
      );

      expect(query.sql).toContain('"vouchers"."redeemed_at" >= $2');
      expect(query.sql).toContain('"vouchers"."redeemed_at" <= $3');
      expect(query.sql).not.toContain('"vouchers"."issued_at"');
      expect(query.params).toEqual([
        "redeemed",
        "2026-06-01T00:00:00.000Z",
        "2026-06-15T23:59:59.999Z",
      ]);
    }
  });

  it("filters against vouchers.issued_at when dateField is 'issued_at'", () => {
    const query = pgDialect.sqlToQuery(
      buildGlobalVoucherRedemptionWhere({
        dateFrom: "2026-05-01",
        dateTo: "2026-05-31",
        dateField: "issued_at",
      }),
    );

    expect(query.sql).toContain('"vouchers"."issued_at" >= $2');
    expect(query.sql).toContain('"vouchers"."issued_at" <= $3');
    expect(query.sql).not.toContain('"vouchers"."redeemed_at"');
    expect(query.params).toEqual([
      "redeemed",
      "2026-05-01T00:00:00.000Z",
      "2026-05-31T23:59:59.999Z",
    ]);
  });

  it("preserves q token search alongside issued_at date filter and redeemed base status", () => {
    const query = pgDialect.sqlToQuery(
      buildGlobalVoucherRedemptionWhere({
        q: "VCH-260601",
        dateFrom: "2026-06-01",
        dateTo: "2026-06-01",
        dateField: "issued_at",
      }),
    );

    expect(query.sql).toContain('"vouchers"."status" = $1');
    expect(query.sql).toContain('"work_orders"."work_order_number" ilike $2');
    expect(query.sql).toContain('"drivers"."name" ilike $3');
    expect(query.sql).toContain('"vouchers"."issued_at" >= $4');
    expect(query.sql).toContain('"vouchers"."issued_at" <= $5');
    expect(query.params).toEqual([
      "redeemed",
      "%260601%",
      "%260601%",
      "2026-06-01T00:00:00.000Z",
      "2026-06-01T23:59:59.999Z",
    ]);
  });
});
