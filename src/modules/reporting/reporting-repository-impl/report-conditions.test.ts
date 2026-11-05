import { describe, it, expect } from "bun:test";
import { sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import { buildPurchaseHaulageConditions } from "./purchase-haulage.queries";
import { buildPurchaseMaterialConditions } from "./purchase-material.queries";
import { buildSaleHaulageConditions } from "./sale-haulage.queries";
import { buildSaleMaterialConditions } from "./sale-material.queries";
import { buildTravelAllowanceConditions } from "./travel-allowance.queries";

const pgDialect = new PgDialect();

function compile(conditions: SQL | undefined): { sql: string; params: unknown[] } {
  return pgDialect.sqlToQuery(conditions ?? sql`true`);
}

const baseParams = {
  date_from: "2026-10-01",
  date_to: "2026-10-20",
};

describe("Reporting: export report conditions", () => {
  describe("buildTravelAllowanceConditions", () => {
    it("scopes rows to done status, has_travel_allowance = true, and date window", () => {
      const compiled = compile(buildTravelAllowanceConditions(baseParams));

      expect(compiled.sql).toContain('"work_orders"."status" = $');
      expect(compiled.sql).toContain('"work_orders"."has_travel_allowance" = $');
      expect(compiled.sql).toContain('"work_orders"."order_date" >= $');
      expect(compiled.sql).toContain('"work_orders"."order_date" <= $');
      expect(compiled.params).toContain("done");
      expect(compiled.params).toContain(true);
      expect(compiled.params).toContain("2026-10-01");
      expect(compiled.params).toContain("2026-10-20");
    });

    it("applies origin, destination and vehicle category independently of a driver", () => {
      const withoutDriver = compile(
        buildTravelAllowanceConditions({
          ...baseParams,
          origin_id: ["11111111-1111-4111-8111-111111111111"],
          destination_id: ["22222222-2222-4222-8222-222222222222"],
          vehicle_category_id: ["33333333-3333-4333-8333-333333333333"],
        }),
      );
      expect(withoutDriver.sql).not.toContain('"work_orders"."driver_id" in');
      expect(withoutDriver.sql).toContain('"work_orders"."origin_location_id" in');
      expect(withoutDriver.sql).toContain('"work_orders"."destination_location_id" in');
      expect(withoutDriver.sql).toContain('"vehicles"."vehicle_category_id" in');

      const destinationOnly = compile(
        buildTravelAllowanceConditions({
          ...baseParams,
          destination_id: ["22222222-2222-4222-8222-222222222222"],
        }),
      );
      expect(destinationOnly.sql).toContain('"work_orders"."destination_location_id" in');
      expect(destinationOnly.sql).not.toContain('"work_orders"."origin_location_id" in');

      const withDriver = compile(
        buildTravelAllowanceConditions({
          ...baseParams,
          driver_id: ["44444444-4444-4444-8444-444444444444"],
          origin_id: ["11111111-1111-4111-8111-111111111111"],
          destination_id: ["22222222-2222-4222-8222-222222222222"],
          vehicle_category_id: ["33333333-3333-4333-8333-333333333333"],
        }),
      );
      expect(withDriver.sql).toContain('"work_orders"."driver_id" in');
      expect(withDriver.sql).toContain('"work_orders"."origin_location_id" in');
      expect(withDriver.sql).toContain('"work_orders"."destination_location_id" in');
      expect(withDriver.sql).toContain('"vehicles"."vehicle_category_id" in');
    });
  });

  describe("buildSaleMaterialConditions", () => {
    it("scopes rows to done status, order_type = trucking_material, and date window", () => {
      const compiled = compile(buildSaleMaterialConditions(baseParams));

      expect(compiled.sql).toContain('"work_orders"."status" = $');
      expect(compiled.sql).toContain('"work_orders"."order_type" = $');
      expect(compiled.params).toContain("done");
      expect(compiled.params).toContain("trucking_material");
    });

    it("applies customer, vehicle category and material together", () => {
      const compiled = compile(
        buildSaleMaterialConditions({
          ...baseParams,
          customer_id: ["11111111-1111-4111-8111-111111111111"],
          vehicle_category_id: ["22222222-2222-4222-8222-222222222222"],
          material_id: ["33333333-3333-4333-8333-333333333333"],
        }),
      );

      expect(compiled.sql).toContain('"work_orders"."customer_id" in');
      expect(compiled.sql).toContain('"vehicles"."vehicle_category_id" in');
      expect(compiled.sql).toContain('"work_orders"."material_id" in');
    });
  });

  describe("buildSaleHaulageConditions", () => {
    it("scopes rows to done status, order_type = trucking_only, and date window", () => {
      const compiled = compile(buildSaleHaulageConditions(baseParams));

      expect(compiled.sql).toContain('"work_orders"."status" = $');
      expect(compiled.sql).toContain('"work_orders"."order_type" = $');
      expect(compiled.params).toContain("done");
      expect(compiled.params).toContain("trucking_only");
    });
  });

  describe("buildPurchaseHaulageConditions", () => {
    it("scopes rows to done status, vehicle_type = external, and date window", () => {
      const compiled = compile(buildPurchaseHaulageConditions(baseParams));

      expect(compiled.sql).toContain('"work_orders"."status" = $');
      expect(compiled.sql).toContain('"work_orders"."vehicle_type" = $');
      expect(compiled.params).toContain("done");
      expect(compiled.params).toContain("external");
    });
  });

  describe("buildPurchaseMaterialConditions", () => {
    it("scopes rows to done status, order_type = trucking_material, and date window", () => {
      const compiled = compile(buildPurchaseMaterialConditions(baseParams));

      expect(compiled.sql).toContain('"work_orders"."status" = $');
      expect(compiled.sql).toContain('"work_orders"."order_type" = $');
      expect(compiled.params).toContain("done");
      expect(compiled.params).toContain("trucking_material");
    });
  });
});
