import { describe, it, expect } from "bun:test";
import { PgDialect } from "drizzle-orm/pg-core";
import { buildPurchaseMaterialConditions } from "./purchase-material.queries";

const pgDialect = new PgDialect();

describe("purchase-material.queries: buildPurchaseMaterialConditions", () => {
  it("scopes rows to status = 'done', order_type = 'trucking_material', and date window", () => {
    const sqlConditions = buildPurchaseMaterialConditions({
      date_from: "2026-10-01",
      date_to: "2026-10-10",
    });

    expect(sqlConditions).toBeDefined();
    const compiled = pgDialect.sqlToQuery(sqlConditions!);
    expect(compiled.sql).toContain('"work_orders"."status" = $');
    expect(compiled.sql).toContain('"work_orders"."order_type" = $');
    expect(compiled.sql).toContain('"work_orders"."order_date" >= $');
    expect(compiled.sql).toContain('"work_orders"."order_date" <= $');
    expect(compiled.params).toContain("done");
    expect(compiled.params).toContain("trucking_material");
    expect(compiled.params).toContain("2026-10-01");
    expect(compiled.params).toContain("2026-10-10");
  });

  it("includes origin_location_id filter when origin_id is provided", () => {
    const originId = "c0a14e10-2c8b-4a01-9a0d-1d2f00000001";
    const sqlConditions = buildPurchaseMaterialConditions({
      date_from: "2026-10-01",
      date_to: "2026-10-10",
      origin_id: [originId],
    });

    expect(sqlConditions).toBeDefined();
    const compiled = pgDialect.sqlToQuery(sqlConditions!);
    expect(compiled.sql).toContain('"work_orders"."origin_location_id" in');
    expect(compiled.params).toContain(originId);
  });

  it("applies material_id even when origin_id is not set (filters are independent)", () => {
    const materialId = "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001";
    const sqlConditions = buildPurchaseMaterialConditions({
      date_from: "2026-10-01",
      date_to: "2026-10-10",
      material_id: [materialId],
    });

    expect(sqlConditions).toBeDefined();
    const compiled = pgDialect.sqlToQuery(sqlConditions!);
    expect(compiled.sql).toContain('"work_orders"."material_id" in');
    expect(compiled.sql).not.toContain('"work_orders"."origin_location_id" in');
    expect(compiled.params).toContain(materialId);
  });

  it("includes material_id filter when origin_id is also set", () => {
    const originId = "c0a14e10-2c8b-4a01-9a0d-1d2f00000001";
    const materialId = "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001";
    const sqlConditions = buildPurchaseMaterialConditions({
      date_from: "2026-10-01",
      date_to: "2026-10-10",
      origin_id: [originId],
      material_id: [materialId],
    });

    expect(sqlConditions).toBeDefined();
    const compiled = pgDialect.sqlToQuery(sqlConditions!);
    expect(compiled.sql).toContain('"work_orders"."origin_location_id" in');
    expect(compiled.sql).toContain('"work_orders"."material_id" in');
    expect(compiled.params).toContain(originId);
    expect(compiled.params).toContain(materialId);
  });
});
