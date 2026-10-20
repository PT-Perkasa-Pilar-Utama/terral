import { describe, it, expect, mock, beforeEach } from "bun:test";
import { NextRequest } from "next/server";
import { PgDialect } from "drizzle-orm/pg-core";
import { ValidationError } from "@/lib/errors";
import { ALL_SALE_HAULAGE_COLUMNS } from "./sale-haulage.schema";
import { computeSaleHaulageVisibleColumns } from "./sale-haulage.service";

const pgDialect = new PgDialect();
let mockRows: Array<Record<string, unknown>> = [];
const defaultAggs = {
  totalCount: 0,
  sumLoadingTon: "0",
  sumLoadingM3: "0",
  sumUnloadingTon: "0",
  sumUnloadingM3: "0",
  sumSelisihTon: "0",
  sumSelisihM3: "0",
};
let mockAggs = { ...defaultAggs };

mock.module("@/db/client", () => ({
  db: {
    select: (fields: unknown) => {
      const isAgg = fields && typeof fields === "object" && "totalCount" in fields;
      const q = {
        from: () => q,
        innerJoin: () => q,
        leftJoin: () => q,
        where: () => (isAgg ? Promise.resolve([mockAggs]) : q),
        orderBy: () => q,
        limit: () => q,
        offset: async () => mockRows,
      };
      return q;
    },
  },
}));

const { saleHaulageService } = await import("./sale-haulage.service");
const { saleHaulageHandler } = await import("./sale-haulage.handler");
const { buildSaleHaulageConditions } =
  await import("../reporting-repository-impl/sale-haulage.queries");
const { validateDateWindow, getTodayInJakarta } = await import("../reporting-date");

describe("Reporting: Sale Haulage", () => {
  beforeEach(() => {
    mockRows = [];
    mockAggs = { ...defaultAggs };
  });

  describe("Date Window Validation", () => {
    it("validates date bounds and formats (AC-R21.03 to R21.05)", () => {
      const cases: [string, string, string][] = [
        ["2026-10-10", "2026-10-05", "Tanggal akhir tidak boleh lebih awal dari tanggal awal"],
        ["2026-08-01", "2026-10-05", "Rentang tanggal maksimal 62 hari"],
        ["2026-07-31", "2026-08-15", "Tanggal awal tidak boleh lebih dari 62 hari yang lalu"],
        ["invalid", "2026-10-13", "Format tanggal tidak valid (harus YYYY-MM-DD)"],
      ];
      for (const [from, to, msg] of cases) {
        expect(() => validateDateWindow(from, to, "2026-10-13")).toThrow(new ValidationError(msg));
      }
      expect(() => validateDateWindow("2026-08-12", "2026-10-12", "2026-10-13")).not.toThrow();
    });
  });

  describe("Column Auto-Hide Rules (MRTM TRM_HID_017 to TRM_HID_023)", () => {
    it("shows all columns by default and hides specific columns on single filter values", () => {
      expect(computeSaleHaulageVisibleColumns({})).toEqual([...ALL_SALE_HAULAGE_COLUMNS]);
      expect(computeSaleHaulageVisibleColumns({ customer_id: ["c1"] })).not.toContain(
        "nama_pelanggan",
      );
      expect(computeSaleHaulageVisibleColumns({ origin_id: ["o1"] })).not.toContain("asal");
      expect(computeSaleHaulageVisibleColumns({ destination_id: ["d1"] })).not.toContain("tujuan");

      const multi = computeSaleHaulageVisibleColumns({
        customer_id: ["c1", "c2"],
        origin_id: ["o1", "o2"],
        destination_id: ["d1", "d2"],
      });
      expect(multi).toContain("nama_pelanggan");
      expect(multi).toContain("asal");
      expect(multi).toContain("tujuan");
    });

    it("filters quantity columns based on quantity_type (AC-R22.08, AC-R24.07)", () => {
      const loadOnly = computeSaleHaulageVisibleColumns({ quantity_type: "loading" });
      expect(loadOnly).toContain("qty_loading_ton");
      expect(loadOnly).not.toContain("qty_unloading_ton");
      expect(loadOnly).not.toContain("selisih_ton");

      const unloadOnly = computeSaleHaulageVisibleColumns({ quantity_type: "unloading" });
      expect(unloadOnly).not.toContain("qty_loading_ton");
      expect(unloadOnly).toContain("qty_unloading_ton");
      expect(unloadOnly).not.toContain("selisih_ton");

      const all = computeSaleHaulageVisibleColumns({ quantity_type: "all" });
      expect(all).toContain("qty_loading_ton");
      expect(all).toContain("qty_unloading_ton");
      expect(all).toContain("selisih_ton");
    });
  });

  describe("Service execution", () => {
    const baseInput = {
      page: 1,
      sort: "tanggal" as const,
      order: "asc" as const,
      quantity_type: "all" as const,
    };

    it("returns paginated report rows, computed totals, and visible columns", async () => {
      const today = getTodayInJakarta();
      mockRows = [
        {
          id: "uuid-1",
          orderDate: today,
          deliveryNoteNumber: "SJ-OA-01",
          plateNumber: "B 1234 XYZ",
          customerName: "ADHI KARYA, PT",
          originName: "QUARRY A",
          destinationName: "BATCHING PLANT B",
          materialName: null,
          loadingVolumeTons: "30.000",
          loadingVolumeM3: "20.000",
          unloadingVolumeTons: "29.500",
          unloadingVolumeM3: "19.600",
          volumeDifferenceTons: "-0.500",
          volumeDifferenceM3: "-0.400",
        },
      ];
      mockAggs = {
        totalCount: 1,
        sumLoadingTon: "30.000",
        sumLoadingM3: "20.000",
        sumUnloadingTon: "29.500",
        sumUnloadingM3: "19.600",
        sumSelisihTon: "-0.500",
        sumSelisihM3: "-0.400",
      };

      const res = await saleHaulageService({ date_from: today, date_to: today, ...baseInput });
      expect(res.success).toBe(true);
      expect(res.meta).toEqual({ page: 1, limit: 10, total: 1 });
      expect(res.data[0]).toMatchObject({
        no: 1,
        nama_pelanggan: "ADHI KARYA, PT",
        asal: "QUARRY A",
        tujuan: "BATCHING PLANT B",
        nama_material: "-",
        qty_loading_ton: "30.000",
        selisih_ton: "-0.500",
      });
      expect(res.totals.qty_loading_ton).toBe("30.000");
      expect(res.totals.selisih_ton).toBe("-0.500");
      expect(res.totals.dpp).toBeNull();
    });

    it("toggles totals based on quantity_type filter", async () => {
      const today = getTodayInJakarta();
      mockAggs = {
        ...defaultAggs,
        totalCount: 1,
        sumLoadingTon: "30.000",
        sumUnloadingTon: "29.5",
      };
      const res = await saleHaulageService({
        date_from: today,
        date_to: today,
        ...baseInput,
        quantity_type: "loading",
      });
      expect(res.totals.qty_loading_ton).toBe("30.000");
      expect(res.totals.qty_unloading_ton).toBeNull();
      expect(res.totals.selisih_ton).toBeNull();
    });

    it("calculates sequential row number correctly on page 2", async () => {
      const today = getTodayInJakarta();
      mockRows = [{ id: "uuid-11", orderDate: today, deliveryNoteNumber: "SJ-11" }];
      mockAggs = { ...defaultAggs, totalCount: 15 };
      const res = await saleHaulageService({
        date_from: today,
        date_to: today,
        ...baseInput,
        page: 2,
      });
      expect(res.data[0]?.no).toBe(11);
    });

    it("handles empty results cleanly with zero totals (AC-R21.06)", async () => {
      const today = getTodayInJakarta();
      const res = await saleHaulageService({ date_from: today, date_to: today, ...baseInput });
      expect(res.success).toBe(true);
      expect(res.data).toHaveLength(0);
      expect(res.totals.qty_loading_ton).toBe("0.000");
    });
  });

  describe("Handler validation", () => {
    const today = getTodayInJakarta();
    const sortCols = [
      "tanggal",
      "no_sj_bds",
      "qty_loading_ton",
      "qty_loading_m3",
      "qty_unloading_ton",
      "qty_unloading_m3",
      "selisih_ton",
      "selisih_m3",
    ];

    it.each(sortCols)("accepts whitelisted sort column '%s'", async (col) => {
      const req = new NextRequest(
        `http://localhost:3000/api/v1/reporting/sale-haulage?date_from=${today}&date_to=${today}&sort=${col}`,
      );
      const res = await saleHaulageHandler(req);
      expect(res.status).toBe(200);
    });

    it("rejects non-whitelisted sort column", async () => {
      const req = new NextRequest(
        `http://localhost:3000/api/v1/reporting/sale-haulage?date_from=${today}&date_to=${today}&sort=invalid`,
      );
      await expect(saleHaulageHandler(req)).rejects.toThrow(
        new ValidationError("Kolom pengurutan tidak valid"),
      );
    });

    it("rejects missing date_from with ValidationError", async () => {
      const req = new NextRequest(
        `http://localhost:3000/api/v1/reporting/sale-haulage?date_to=${today}`,
      );
      await expect(saleHaulageHandler(req)).rejects.toThrow(
        new ValidationError("Data filter tidak valid"),
      );
    });
  });

  describe("Query Conditions & Cascading Scope", () => {
    it("scopes rows to status = 'done', order_type = 'trucking_only', and date window", () => {
      const cond = buildSaleHaulageConditions({ date_from: "2026-10-01", date_to: "2026-10-10" });
      const compiled = pgDialect.sqlToQuery(cond!);
      expect(compiled.sql).toContain('"work_orders"."status" = $');
      expect(compiled.sql).toContain('"work_orders"."order_type" = $');
      expect(compiled.params).toContain("done");
      expect(compiled.params).toContain("trucking_only");
    });

    it("enforces cascading chain: customer -> origin -> destination -> vehicle_category", () => {
      const cId = "c0a14e10-2c8b-4a01-9a0d-1d2f00000001";
      const oId = "d0a14e10-2c8b-4a01-9a0d-1d2f00000002";
      const dId = "e0a14e10-2c8b-4a01-9a0d-1d2f00000003";
      const vId = "b1a14e10-2c8b-4a01-9a0d-1d2f00000004";

      const noCust = buildSaleHaulageConditions({
        date_from: "2026-10-01",
        date_to: "2026-10-10",
        origin_id: [oId],
      });
      expect(pgDialect.sqlToQuery(noCust!).sql).not.toContain(
        '"work_orders"."origin_location_id" in',
      );

      const full = buildSaleHaulageConditions({
        date_from: "2026-10-01",
        date_to: "2026-10-10",
        customer_id: [cId],
        origin_id: [oId],
        destination_id: [dId],
        vehicle_category_id: [vId],
      });
      const comp = pgDialect.sqlToQuery(full!);
      expect(comp.sql).toContain('"work_orders"."customer_id" in');
      expect(comp.sql).toContain('"work_orders"."origin_location_id" in');
      expect(comp.sql).toContain('"work_orders"."destination_location_id" in');
      expect(comp.sql).toContain('"vehicles"."vehicle_category_id" in');
    });
  });
});
