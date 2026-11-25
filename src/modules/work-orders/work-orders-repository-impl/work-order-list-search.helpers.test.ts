import { describe, it, expect } from "bun:test";
import { PgDialect } from "drizzle-orm/pg-core";
import { buildWorkOrderListWhere } from "./work-order-list-search.helpers";

const pgDialect = new PgDialect();

describe("buildWorkOrderListWhere (BE-CR-23)", () => {
  it("skips search predicate and relation joins on whitespace-only query", () => {
    const result = buildWorkOrderListWhere({
      status: "ongoing",
      q: "   ",
      searchColumns: ["customer_name"],
    });

    expect(result.needsRelationJoins).toBe(false);
    expect(result.whereClause).toBeDefined();
    if (!result.whereClause) throw new Error("Expected whereClause");
    const compiled = pgDialect.sqlToQuery(result.whereClause);
    expect(compiled.sql).toContain('"work_orders"."status" =');
    expect(compiled.sql).not.toContain("ilike");
  });

  it("uses all-column tokenized search including relation columns on ongoing when searchColumns is absent", () => {
    const result = buildWorkOrderListWhere({
      status: "ongoing",
      q: "Budi B9898",
    });

    expect(result.needsRelationJoins).toBe(true);
    expect(result.whereClause).toBeDefined();
    if (!result.whereClause) throw new Error("Expected whereClause");
    const compiled = pgDialect.sqlToQuery(result.whereClause);
    expect(compiled.sql).toContain('"work_orders"."work_order_number" ilike');
    expect(compiled.sql).toContain('"work_orders"."display_number" ilike');
    expect(compiled.sql).toContain('"work_orders"."delivery_note_number" ilike');
    expect(compiled.sql).toContain('"work_orders"."delivery_order_number" ilike');
    expect(compiled.sql).toContain('"customers"."name" ilike');
    expect(compiled.sql).toContain("replace(\"vehicles\".\"plate_number\", ' ', '') ilike");
    expect(compiled.sql).toContain('"drivers"."name" ilike');
    expect(compiled.sql).toContain('"wo_list_destination_location"."name" ilike');
    expect(compiled.params).toContain("%budi%");
    expect(compiled.params).toContain("%b9898%");
  });

  it("narrows ongoing/ready search strictly to selected relation columns", () => {
    const result = buildWorkOrderListWhere({
      status: "ready_to_process",
      q: "Cianjur",
      searchColumns: ["driver_name", "destination_location"],
    });

    expect(result.needsRelationJoins).toBe(true);
    expect(result.whereClause).toBeDefined();
    if (!result.whereClause) throw new Error("Expected whereClause");
    const compiled = pgDialect.sqlToQuery(result.whereClause);
    expect(compiled.sql).toContain('"drivers"."name" ilike');
    expect(compiled.sql).toContain('"wo_list_destination_location"."name" ilike');
    expect(compiled.sql).not.toContain('"work_orders"."work_order_number" ilike');
    expect(compiled.sql).not.toContain('"customers"."name" ilike');
    expect(compiled.sql).not.toContain('replace("vehicles"."plate_number"');
  });

  it("avoids relation joins on count when selected columns only target work_orders", () => {
    const result = buildWorkOrderListWhere({
      status: "ongoing",
      q: "260110",
      searchColumns: ["work_order_number", "delivery_note_number"],
    });

    expect(result.needsRelationJoins).toBe(false);
    expect(result.whereClause).toBeDefined();
    if (!result.whereClause) throw new Error("Expected whereClause");
    const compiled = pgDialect.sqlToQuery(result.whereClause);
    expect(compiled.sql).toContain('"work_orders"."work_order_number" ilike');
    expect(compiled.sql).toContain('"work_orders"."delivery_note_number" ilike');
    expect(compiled.sql).not.toContain('"customers"."name" ilike');
    expect(compiled.sql).not.toContain('"drivers"."name" ilike');
  });

  it("keeps done tab search strictly limited to the 4 work_orders columns even if searchColumns is sent", () => {
    const result = buildWorkOrderListWhere({
      status: "done",
      q: "260110",
      searchColumns: ["customer_name", "driver_name", "plate_number", "destination_location"],
    });

    expect(result.needsRelationJoins).toBe(false);
    expect(result.whereClause).toBeDefined();
    if (!result.whereClause) throw new Error("Expected whereClause");
    const compiled = pgDialect.sqlToQuery(result.whereClause);
    expect(compiled.sql).toContain('"work_orders"."work_order_number" ilike');
    expect(compiled.sql).toContain('"work_orders"."display_number" ilike');
    expect(compiled.sql).toContain('"work_orders"."delivery_note_number" ilike');
    expect(compiled.sql).toContain('"work_orders"."delivery_order_number" ilike');
    expect(compiled.sql).not.toContain('"customers"."name" ilike');
    expect(compiled.sql).not.toContain('"drivers"."name" ilike');
    expect(compiled.sql).not.toContain('replace("vehicles"."plate_number"');
    expect(compiled.sql).not.toContain('"wo_list_destination_location"."name" ilike');
  });
});
