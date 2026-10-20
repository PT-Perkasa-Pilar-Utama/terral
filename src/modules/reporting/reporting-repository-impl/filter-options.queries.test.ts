import { describe, it, expect } from "bun:test";
import { and } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import { buildReportBaseConditions, buildAncestorConditions } from "./filter-options.queries";

const pgDialect = new PgDialect();

describe("Reporting: Filter Options - Query Builders", () => {
  describe("buildReportBaseConditions", () => {
    it("scopes travel-allowance to status = 'done' and has_travel_allowance = true", () => {
      const conds = buildReportBaseConditions("travel-allowance");
      const compiled = pgDialect.sqlToQuery(and(...conds)!);
      expect(compiled.sql).toContain('"work_orders"."status" = $');
      expect(compiled.sql).toContain('"work_orders"."has_travel_allowance" = $');
      expect(compiled.params).toContain("done");
      expect(compiled.params).toContain(true);
    });

    it("scopes sale-haulage to status = 'done' and order_type = 'trucking_only'", () => {
      const conds = buildReportBaseConditions("sale-haulage");
      const compiled = pgDialect.sqlToQuery(and(...conds)!);
      expect(compiled.sql).toContain('"work_orders"."status" = $');
      expect(compiled.sql).toContain('"work_orders"."order_type" = $');
      expect(compiled.params).toContain("done");
      expect(compiled.params).toContain("trucking_only");
    });

    it("scopes purchase-haulage to status = 'done' and vehicle_type = 'external'", () => {
      const conds = buildReportBaseConditions("purchase-haulage");
      const compiled = pgDialect.sqlToQuery(and(...conds)!);
      expect(compiled.sql).toContain('"work_orders"."status" = $');
      expect(compiled.sql).toContain('"work_orders"."vehicle_type" = $');
      expect(compiled.params).toContain("done");
      expect(compiled.params).toContain("external");
    });

    it("scopes material reports to status = 'done' and order_type = 'trucking_material'", () => {
      for (const rep of ["purchase-material", "sale-material"] as const) {
        const conds = buildReportBaseConditions(rep);
        const compiled = pgDialect.sqlToQuery(and(...conds)!);
        expect(compiled.sql).toContain('"work_orders"."status" = $');
        expect(compiled.sql).toContain('"work_orders"."order_type" = $');
        expect(compiled.params).toContain("done");
        expect(compiled.params).toContain("trucking_material");
      }
    });
  });

  describe("buildAncestorConditions", () => {
    it("builds conditions for provided ancestors", () => {
      const conds = buildAncestorConditions({
        report: "purchase-haulage",
        filter: "origin",
        date_from: "2026-10-01",
        date_to: "2026-10-20",
        supplier_id: ["11111111-1111-4111-8111-111111111111"],
      });
      const compiled = pgDialect.sqlToQuery(and(...conds)!);
      expect(compiled.sql).toContain('"vehicles"."supplier_id" in');
    });
  });
});
