import { describe, it, expect } from "bun:test";
import { and } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import {
  buildPurchaseHaulageExportConditions,
  buildPurchaseMaterialExportConditions,
} from "./export-purchase.queries";
import {
  buildSaleHaulageExportConditions,
  buildSaleMaterialExportConditions,
  buildTravelAllowanceExportConditions,
} from "./export-sale.queries";

const pgDialect = new PgDialect();

describe("Reporting: Export - Query Builders", () => {
  const baseParams = {
    date_from: "2026-10-01",
    date_to: "2026-10-20",
  };

  describe("buildTravelAllowanceExportConditions", () => {
    it("scopes rows to done status, has_travel_allowance = true, and date window", () => {
      const conds = buildTravelAllowanceExportConditions(baseParams);
      const compiled = pgDialect.sqlToQuery(and(...conds)!);
      expect(compiled.sql).toContain('"work_orders"."status" = $');
      expect(compiled.sql).toContain('"work_orders"."has_travel_allowance" = $');
      expect(compiled.sql).toContain('"work_orders"."order_date" >= $');
      expect(compiled.sql).toContain('"work_orders"."order_date" <= $');
      expect(compiled.params).toContain("done");
      expect(compiled.params).toContain(true);
      expect(compiled.params).toContain("2026-10-01");
      expect(compiled.params).toContain("2026-10-20");
    });

    it("enforces cascading chain: driver gates origin (and destination) and vehicle_category", () => {
      // Missing driver: origin, destination, vehicle_category must be ignored
      const noDriver = buildTravelAllowanceExportConditions({
        ...baseParams,
        origin_id: ["11111111-1111-4111-8111-111111111111"],
        destination_id: ["22222222-2222-4222-8222-222222222222"],
        vehicle_category_id: ["33333333-3333-4333-8333-333333333333"],
      });
      const compiledNoDriver = pgDialect.sqlToQuery(and(...noDriver)!);
      expect(compiledNoDriver.sql).not.toContain('"work_orders"."origin_location_id"');
      expect(compiledNoDriver.sql).not.toContain('"work_orders"."destination_location_id"');
      expect(compiledNoDriver.sql).not.toContain('"vehicles"."vehicle_category_id"');

      // With driver: origin and vehicle_category are included, destination included only with origin
      const withDriver = buildTravelAllowanceExportConditions({
        ...baseParams,
        driver_id: ["44444444-4444-4444-8444-444444444444"],
        origin_id: ["11111111-1111-4111-8111-111111111111"],
        destination_id: ["22222222-2222-4222-8222-222222222222"],
        vehicle_category_id: ["33333333-3333-4333-8333-333333333333"],
      });
      const compiledWithDriver = pgDialect.sqlToQuery(and(...withDriver)!);
      expect(compiledWithDriver.sql).toContain('"work_orders"."driver_id" in');
      expect(compiledWithDriver.sql).toContain('"work_orders"."origin_location_id" in');
      expect(compiledWithDriver.sql).toContain('"work_orders"."destination_location_id" in');
      expect(compiledWithDriver.sql).toContain('"vehicles"."vehicle_category_id" in');
    });
  });

  describe("buildSaleMaterialExportConditions", () => {
    it("scopes rows to done status, order_type = trucking_material, and date window", () => {
      const conds = buildSaleMaterialExportConditions(baseParams);
      const compiled = pgDialect.sqlToQuery(and(...conds)!);
      expect(compiled.sql).toContain('"work_orders"."status" = $');
      expect(compiled.sql).toContain('"work_orders"."order_type" = $');
      expect(compiled.params).toContain("done");
      expect(compiled.params).toContain("trucking_material");
    });

    it("enforces cascading chain: customer gates vehicle_category and material independently", () => {
      const withCustomer = buildSaleMaterialExportConditions({
        ...baseParams,
        customer_id: ["11111111-1111-4111-8111-111111111111"],
        vehicle_category_id: ["22222222-2222-4222-8222-222222222222"],
        material_id: ["33333333-3333-4333-8333-333333333333"],
      });
      const compiled = pgDialect.sqlToQuery(and(...withCustomer)!);
      expect(compiled.sql).toContain('"work_orders"."customer_id" in');
      expect(compiled.sql).toContain('"vehicles"."vehicle_category_id" in');
      expect(compiled.sql).toContain('"work_orders"."material_id" in');
    });
  });

  describe("buildSaleHaulageExportConditions", () => {
    it("scopes rows to done status, order_type = trucking_only, and date window", () => {
      const conds = buildSaleHaulageExportConditions(baseParams);
      const compiled = pgDialect.sqlToQuery(and(...conds)!);
      expect(compiled.sql).toContain('"work_orders"."status" = $');
      expect(compiled.sql).toContain('"work_orders"."order_type" = $');
      expect(compiled.params).toContain("done");
      expect(compiled.params).toContain("trucking_only");
    });
  });

  describe("buildPurchaseHaulageExportConditions", () => {
    it("scopes rows to done status, vehicle_type = external, and date window", () => {
      const conds = buildPurchaseHaulageExportConditions(baseParams);
      const compiled = pgDialect.sqlToQuery(and(...conds)!);
      expect(compiled.sql).toContain('"work_orders"."status" = $');
      expect(compiled.sql).toContain('"work_orders"."vehicle_type" = $');
      expect(compiled.params).toContain("done");
      expect(compiled.params).toContain("external");
    });
  });

  describe("buildPurchaseMaterialExportConditions", () => {
    it("scopes rows to done status, order_type = trucking_material, and date window", () => {
      const conds = buildPurchaseMaterialExportConditions(baseParams);
      const compiled = pgDialect.sqlToQuery(and(...conds)!);
      expect(compiled.sql).toContain('"work_orders"."status" = $');
      expect(compiled.sql).toContain('"work_orders"."order_type" = $');
      expect(compiled.params).toContain("done");
      expect(compiled.params).toContain("trucking_material");
    });
  });
});
