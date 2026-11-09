import { describe, it, expect, mock, beforeEach } from "bun:test";
import { NextRequest } from "next/server";
import { PgDialect } from "drizzle-orm/pg-core";
import { ValidationError } from "@/lib/errors";
import { ALL_SALE_MATERIAL_COLUMNS } from "./sale-material.schema";
import { computeSaleMaterialVisibleColumns } from "./sale-material.service";

const pgDialect = new PgDialect();
let mockRows: Array<Record<string, unknown>> = [];
let mockAggregates = { totalCount: 0, sumQtyTon: "0", sumQtyM3: "0" };

// Mock @/db/client
mock.module("@/db/client", () => {
  const selectMock = (fields: unknown) => {
    const isAgg = fields && typeof fields === "object" && "totalCount" in fields;
    const queryMock = {
      from: () => queryMock,
      innerJoin: () => queryMock,
      leftJoin: () => queryMock,
      where: () => (isAgg ? Promise.resolve([mockAggregates]) : queryMock),
      orderBy: () => queryMock,
      limit: () => queryMock,
      offset: async () => mockRows,
    };
    return queryMock;
  };
  return { db: { select: selectMock } };
});

const { saleMaterialService } = await import("./sale-material.service");
const { saleMaterialHandler } = await import("./sale-material.handler");
const { buildSaleMaterialConditions } =
  await import("../reporting-repository-impl/sale-material.queries");
const { validateDateWindow, getTodayInJakarta } = await import("../reporting-date");

describe("Reporting: Sale Material", () => {
  beforeEach(() => {
    mockRows = [];
    mockAggregates = { totalCount: 0, sumQtyTon: "0", sumQtyM3: "0" };
  });

  describe("Date Window Validation", () => {
    it("validates date bounds and formats (AC-R15.03 to R15.05)", () => {
      expect(() => validateDateWindow("2026-10-10", "2026-10-05", "2026-10-13")).toThrow(
        new ValidationError("Tanggal akhir tidak boleh lebih awal dari tanggal awal"),
      );
      expect(() => validateDateWindow("2026-08-01", "2026-10-05", "2026-10-13")).toThrow(
        new ValidationError("Rentang tanggal maksimal 62 hari"),
      );
      expect(() => validateDateWindow("2026-07-31", "2026-08-15", "2026-10-13")).not.toThrow();
      expect(() => validateDateWindow("invalid", "2026-10-13", "2026-10-13")).toThrow(
        new ValidationError("Format tanggal tidak valid (harus YYYY-MM-DD)"),
      );
      expect(() => validateDateWindow("2026-08-12", "2026-10-12", "2026-10-13")).not.toThrow();
      expect(() => validateDateWindow("2026-10-01", "2026-10-01", "2026-10-13")).not.toThrow();
    });
  });

  describe("Column Auto-Hide Rules (MRTM TRM_HID_013 to TRM_HID_016)", () => {
    it("shows all columns when no filters or multiple customers set (TRM_HID_013)", () => {
      expect(computeSaleMaterialVisibleColumns({})).toEqual([...ALL_SALE_MATERIAL_COLUMNS]);
      const multi = computeSaleMaterialVisibleColumns({ customer_id: ["id-1", "id-2"] });
      expect(multi).toEqual([...ALL_SALE_MATERIAL_COLUMNS]);
    });

    it("hides nama_pelanggan when customer filter has exactly 1 value (TRM_HID_014)", () => {
      const visible = computeSaleMaterialVisibleColumns({ customer_id: ["cust-1"] });
      expect(visible).not.toContain("nama_pelanggan");
      expect(visible).toContain("nopol");
      expect(visible).toContain("no_sj_bds");
      expect(visible).toContain("nama_material");
    });

    it("hides nama_material too when exactly one material is set, keeping the other columns (TRM_HID_015, TRM_HID_016)", () => {
      const visible = computeSaleMaterialVisibleColumns({
        customer_id: ["cust-1"],
        vehicle_category_id: ["veh-1"],
        material_id: ["mat-1"],
      });
      expect(visible).not.toContain("nama_pelanggan");
      expect(visible).not.toContain("nama_material");
      expect(visible).toContain("nopol");
      expect(visible).toContain("no_sj_bds");
    });

    it("keeps nama_material when several materials are set", () => {
      const visible = computeSaleMaterialVisibleColumns({
        customer_id: ["cust-1"],
        material_id: ["mat-1", "mat-2"],
      });
      expect(visible).not.toContain("nama_pelanggan");
      expect(visible).toContain("nama_material");
    });
  });

  describe("Service execution", () => {
    it("returns paginated report rows, computed totals, and visible columns (AC-R13.01 to R13.05)", async () => {
      const today = getTodayInJakarta();
      mockRows = [
        {
          id: "uuid-001",
          orderDate: today,
          deliveryNoteNumber: "SJ-1001",
          plateNumber: "B 9123 XYZ",
          customerName: "WASKITA, PT",
          materialName: "SPLIT 5-25 EX BMI",
          unloadingVolumeTons: "35.000",
          unloadingVolumeM3: "25.000",
        },
      ];
      mockAggregates = { totalCount: 1, sumQtyTon: "35.000", sumQtyM3: "25.000" };

      const result = await saleMaterialService({
        date_from: today,
        date_to: today,
        page: 1,
      });

      expect(result.success).toBe(true);
      expect(result.meta).toEqual({ page: 1, limit: 10, total: 1 });
      expect(result.data).toHaveLength(1);

      const row = result.data[0];
      expect(row?.no).toBe(1);
      expect(row?.tanggal).toBe(today);
      expect(row?.nama_pelanggan).toBe("WASKITA, PT");
      expect(row?.no_sj_bds).toBe("SJ-1001");
      expect(row?.nopol).toBe("B 9123 XYZ");
      expect(row?.nama_material).toBe("SPLIT 5-25 EX BMI");
      expect(row?.qty_ton).toBe("35.000"); // AC-R13.06: unloading volume
      expect(row?.qty_m3).toBe("25.000"); // AC-R13.06: unloading volume
      expect(row?.harsat).toBeNull();
      expect(row?.dpp).toBeNull();
      expect(row?.ppn).toBeNull();
      expect(row?.total).toBeNull();

      expect(result.totals).toEqual({
        qty_ton: "35.000",
        qty_m3: "25.000",
        dpp: null,
        ppn: null,
        total: null,
      });
      expect(result.visible_columns).toEqual([...ALL_SALE_MATERIAL_COLUMNS]);
    });

    it("calculates sequential row number correctly on page 2", async () => {
      const today = getTodayInJakarta();
      mockRows = [
        {
          id: "uuid-011",
          orderDate: today,
          deliveryNoteNumber: "SJ-1011",
          plateNumber: "B 1234 ABC",
          customerName: "BRIK, PT",
          materialName: "PASIR 0-5",
          unloadingVolumeTons: "30.000",
          unloadingVolumeM3: "20.000",
        },
      ];
      mockAggregates = { totalCount: 15, sumQtyTon: "450.000", sumQtyM3: "300.000" };

      const result = await saleMaterialService({
        date_from: today,
        date_to: today,
        page: 2,
      });
      expect(result.data[0]?.no).toBe(11);
    });

    it("handles empty results cleanly with zero totals (AC-R15.06)", async () => {
      const today = getTodayInJakarta();
      const result = await saleMaterialService({
        date_from: today,
        date_to: today,
        page: 1,
      });
      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(0);
      expect(result.meta.total).toBe(0);
      expect(result.totals.qty_ton).toBe("0.000");
      expect(result.totals.qty_m3).toBe("0.000");
    });

    it("hides nama_material in the response when exactly one material is applied under a customer", async () => {
      const today = getTodayInJakarta();
      const result = await saleMaterialService({
        date_from: today,
        date_to: today,
        customer_id: ["c0a14e10-2c8b-4a01-9a0d-1d2f00000001"],
        material_id: ["d2a4e10f-2c8b-4a01-9a0d-1d2f00002001"],
        page: 1,
      });
      expect(result.visible_columns).not.toContain("nama_pelanggan");
      expect(result.visible_columns).not.toContain("nama_material");
      expect(result.visible_columns).toContain("nopol");
    });

    it("hides nama_material when exactly one material is sent without a customer (filters are independent)", async () => {
      const today = getTodayInJakarta();
      const result = await saleMaterialService({
        date_from: today,
        date_to: today,
        material_id: ["d2a4e10f-2c8b-4a01-9a0d-1d2f00002001"],
        page: 1,
      });
      expect(result.visible_columns).not.toContain("nama_material");
      expect(result.visible_columns).toContain("nama_pelanggan");
      expect(result.visible_columns).toContain("nopol");
    });
  });

  describe("Handler validation", () => {
    it("rejects request missing date_from with ValidationError", async () => {
      const today = getTodayInJakarta();
      const req = new NextRequest(
        `http://localhost:3000/api/v1/reporting/sale-material?date_to=${today}`,
      );
      await expect(saleMaterialHandler(req)).rejects.toThrow(
        new ValidationError("Data filter tidak valid"),
      );
    });

    it("accepts valid customer_id, vehicle_category_id, and material_id query parameters", async () => {
      const today = getTodayInJakarta();
      const cId = "c0a14e10-2c8b-4a01-9a0d-1d2f00000001";
      const vId = "b1a14e10-2c8b-4a01-9a0d-1d2f00000002";
      const mId = "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001";
      const req = new NextRequest(
        `http://localhost:3000/api/v1/reporting/sale-material?date_from=${today}&date_to=${today}&customer_id=${cId}&vehicle_category_id=${vId}&material_id=${mId}`,
      );
      const res = await saleMaterialHandler(req);
      expect(res.status).toBe(200);
    });
  });

  describe("Query Conditions & Independent Filters", () => {
    it("scopes rows to status = 'done', order_type = 'trucking_material', and date window", () => {
      const sqlConditions = buildSaleMaterialConditions({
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

    it("applies vehicle_category_id and material_id even when customer_id is not set", () => {
      const vId = "b1a14e10-2c8b-4a01-9a0d-1d2f00000002";
      const mId = "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001";
      const sqlConditions = buildSaleMaterialConditions({
        date_from: "2026-10-01",
        date_to: "2026-10-10",
        vehicle_category_id: [vId],
        material_id: [mId],
      });
      expect(sqlConditions).toBeDefined();
      const compiled = pgDialect.sqlToQuery(sqlConditions!);
      expect(compiled.sql).toContain('"vehicles"."vehicle_category_id" in');
      expect(compiled.sql).toContain('"work_orders"."material_id" in');
      expect(compiled.sql).not.toContain('"work_orders"."customer_id" in');
      expect(compiled.params).toContain(vId);
      expect(compiled.params).toContain(mId);
    });

    it("includes customer_id, vehicle_category_id and material_id when all are set (AC-R14.04, AC-R14.05)", () => {
      const cId = "c0a14e10-2c8b-4a01-9a0d-1d2f00000001";
      const vId = "b1a14e10-2c8b-4a01-9a0d-1d2f00000002";
      const mId = "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001";
      const sqlConditions = buildSaleMaterialConditions({
        date_from: "2026-10-01",
        date_to: "2026-10-10",
        customer_id: [cId],
        vehicle_category_id: [vId],
        material_id: [mId],
      });
      expect(sqlConditions).toBeDefined();
      const compiled = pgDialect.sqlToQuery(sqlConditions!);
      expect(compiled.sql).toContain('"work_orders"."customer_id" in');
      expect(compiled.sql).toContain('"vehicles"."vehicle_category_id" in');
      expect(compiled.sql).toContain('"work_orders"."material_id" in');
      expect(compiled.params).toContain(cId);
      expect(compiled.params).toContain(vId);
      expect(compiled.params).toContain(mId);
    });
  });
});
