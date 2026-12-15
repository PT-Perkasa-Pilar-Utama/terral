import { describe, it, expect, mock, beforeEach } from "bun:test";
import { NextRequest } from "next/server";
import { PgDialect } from "drizzle-orm/pg-core";
import { ValidationError } from "@/lib/errors";
import { ALL_TRAVEL_ALLOWANCE_COLUMNS } from "./travel-allowance.schema";
import { computeTravelAllowanceVisibleColumns } from "./travel-allowance.service";

const pgDialect = new PgDialect();
let mockRows: Array<Record<string, unknown>> = [];
const defaultAggs = { totalCount: 0, sumTravelAllowance: "0" };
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

const { travelAllowanceService } = await import("./travel-allowance.service");
const { travelAllowanceHandler } = await import("./travel-allowance.handler");
const { buildTravelAllowanceConditions, redeemedPrimaryTravelAllowanceAmount } =
  await import("../reporting-repository-impl/travel-allowance.queries");
const { validateDateWindow, getTodayInJakarta } = await import("../reporting-date");

describe("Reporting: Travel Allowance", () => {
  beforeEach(() => {
    mockRows = [];
    mockAggs = { ...defaultAggs };
  });

  describe("Date Window Validation", () => {
    it("validates date bounds and formats (AC-R27.03 to R27.05)", () => {
      const cases: [string, string, string][] = [
        ["2026-10-10", "2026-10-05", "Tanggal akhir tidak boleh lebih awal dari tanggal awal"],
        ["2026-08-01", "2026-10-05", "Rentang tanggal maksimal 62 hari"],
        ["invalid", "2026-10-13", "Format tanggal tidak valid (harus YYYY-MM-DD)"],
      ];
      for (const [from, to, msg] of cases) {
        expect(() => validateDateWindow(from, to, "2026-10-13")).toThrow(new ValidationError(msg));
      }
      expect(() => validateDateWindow("2026-08-12", "2026-10-12", "2026-10-13")).not.toThrow();
      expect(() => validateDateWindow("2026-07-31", "2026-08-15", "2026-10-13")).not.toThrow();
    });
  });

  describe("Column Auto-Hide Rules (MRTM TRM_HID_024 to TRM_HID_030)", () => {
    it("shows all columns by default and hides specific columns on single filter values", () => {
      expect(computeTravelAllowanceVisibleColumns({})).toEqual([...ALL_TRAVEL_ALLOWANCE_COLUMNS]);
      expect(computeTravelAllowanceVisibleColumns({ driver_id: ["d1"] })).not.toContain(
        "nama_sopir",
      );
      expect(computeTravelAllowanceVisibleColumns({ origin_id: ["o1"] })).not.toContain("asal");
      expect(computeTravelAllowanceVisibleColumns({ destination_id: ["dest1"] })).not.toContain(
        "tujuan",
      );

      // vehicle_category_id single filter does NOT hide jenis_kendaraan (AC-R26.04)
      const vehSingle = computeTravelAllowanceVisibleColumns({ vehicle_category_id: ["v1"] });
      expect(vehSingle).toContain("jenis_kendaraan");

      // Multiple values keep columns visible
      const multi = computeTravelAllowanceVisibleColumns({
        driver_id: ["d1", "d2"],
        origin_id: ["o1", "o2"],
        destination_id: ["dest1", "dest2"],
      });
      expect(multi).toContain("nama_sopir");
      expect(multi).toContain("asal");
      expect(multi).toContain("tujuan");
    });
  });

  describe("Service execution", () => {
    const baseInput = {
      page: 1,
    };

    it("returns paginated report rows, computed totals, and visible columns", async () => {
      const today = getTodayInJakarta();
      mockRows = [
        {
          id: "uuid-1",
          orderDate: today,
          driverName: "AYUB",
          plateNumber: "B 9123 XYZ",
          vehicleCategoryName: "DT TRONTON",
          deliveryNoteNumber: "SJ-UJ-01",
          materialName: "PASIR",
          originName: "TBM",
          destinationName: "PBI A",
          travelAllowanceAmount: "500000.00",
        },
      ];
      mockAggs = { totalCount: 1, sumTravelAllowance: "500000.00" };

      const res = await travelAllowanceService({ date_from: today, date_to: today, ...baseInput });
      expect(res.success).toBe(true);
      expect(res.meta).toEqual({ page: 1, limit: 10, total: 1 });
      expect(res.data[0]).toEqual({
        no: 1,
        tanggal: today,
        nama_sopir: "AYUB",
        nopol: "B 9123 XYZ",
        jenis_kendaraan: "DT TRONTON",
        no_sj_bds: "SJ-UJ-01",
        nama_material: "PASIR",
        asal: "TBM",
        tujuan: "PBI A",
        uang_jalan: "500000.00",
      });
      expect(res.totals.uang_jalan).toBe("500000.00");
      expect(res.visible_columns).toEqual([...ALL_TRAVEL_ALLOWANCE_COLUMNS]);
    });

    it("returns zero for invalidated, unredeemed, missing, and additional-only primary vouchers", async () => {
      const today = getTodayInJakarta();
      mockRows = [
        {
          id: "redeemed-primary",
          orderDate: today,
          deliveryNoteNumber: "SJ-PRIMARY",
          travelAllowanceAmount: "500000.00",
        },
        {
          id: "invalidated-primary",
          orderDate: today,
          deliveryNoteNumber: "SJ-INVALIDATED",
          travelAllowanceAmount: "0",
        },
        {
          id: "unredeemed-primary",
          orderDate: today,
          deliveryNoteNumber: "SJ-UNREDEEMED",
          travelAllowanceAmount: "0",
        },
        {
          id: "no-primary",
          orderDate: today,
          deliveryNoteNumber: "SJ-NONE",
          travelAllowanceAmount: "0",
        },
        {
          id: "redeemed-additional-only",
          orderDate: today,
          deliveryNoteNumber: "SJ-ADDITIONAL",
          travelAllowanceAmount: "0",
        },
      ];
      mockAggs = { totalCount: 5, sumTravelAllowance: "500000.00" };

      const response = await travelAllowanceService({
        date_from: today,
        date_to: today,
        ...baseInput,
      });

      expect(response.data.map((row) => row.uang_jalan)).toEqual([
        "500000.00",
        "0.00",
        "0.00",
        "0.00",
        "0.00",
      ]);
      expect(response.meta.total).toBe(5);
      expect(response.totals.uang_jalan).toBe("500000.00");
    });

    it("calculates sequential row number correctly on page 2", async () => {
      const today = getTodayInJakarta();
      mockRows = [
        {
          id: "uuid-11",
          orderDate: today,
          deliveryNoteNumber: "SJ-11",
          travelAllowanceAmount: "300000.00",
        },
      ];
      mockAggs = { totalCount: 15, sumTravelAllowance: "4500000.00" };
      const res = await travelAllowanceService({
        date_from: today,
        date_to: today,
        ...baseInput,
        page: 2,
      });
      expect(res.data[0]?.no).toBe(11);
    });

    it("handles empty results cleanly with zero totals (AC-R27.06)", async () => {
      const today = getTodayInJakarta();
      const res = await travelAllowanceService({ date_from: today, date_to: today, ...baseInput });
      expect(res.success).toBe(true);
      expect(res.data).toHaveLength(0);
      expect(res.totals.uang_jalan).toBe("0.00");
    });
  });

  describe("Handler validation", () => {
    const today = getTodayInJakarta();

    it("rejects missing date_from with ValidationError", async () => {
      const req = new NextRequest(
        `http://localhost:3000/api/v1/reporting/travel-allowance?date_to=${today}`,
      );
      await expect(travelAllowanceHandler(req)).rejects.toThrow(
        new ValidationError("Data filter tidak valid"),
      );
    });
  });

  describe("Query Conditions & Cascading Scope", () => {
    it("scopes rows to status = 'done', has_travel_allowance = true, and date window", () => {
      const cond = buildTravelAllowanceConditions({
        date_from: "2026-10-01",
        date_to: "2026-10-10",
      });
      const compiled = pgDialect.sqlToQuery(cond!);
      expect(compiled.sql).toContain('"work_orders"."status" = $');
      expect(compiled.sql).toContain('"work_orders"."has_travel_allowance" = $');
      expect(compiled.params).toContain("done");
      expect(compiled.params).toContain(true);
      expect(compiled.params).toContain("2026-10-01");
      expect(compiled.params).toContain("2026-10-10");
    });

    it("selects the latest redeemed primary voucher amount without dropping its SPK", () => {
      const compiled = pgDialect.sqlToQuery(redeemedPrimaryTravelAllowanceAmount());

      expect(compiled.sql).toContain('"vouchers"."work_order_id" = "work_orders"."id"');
      expect(compiled.sql).toContain('"vouchers"."redeemed_at" desc');
      expect(compiled.sql).toContain("limit 1");
      expect(compiled.params).toContain("primary");
      expect(compiled.params).toContain("redeemed");
    });

    it("returns zero when no redeemed primary voucher exists", () => {
      const compiled = pgDialect.sqlToQuery(redeemedPrimaryTravelAllowanceAmount());

      expect(compiled.sql).toContain("coalesce(");
      expect(compiled.sql).toContain("\n    0\n");
      expect(compiled.params).not.toContain("additional");
    });

    it("applies filters independently with or without a driver or origin", () => {
      const [dId, oId, destId, vId] = [
        "a0a14e10-2c8b-4a01-9a0d-1d2f00000001",
        "b0a14e10-2c8b-4a01-9a0d-1d2f00000002",
        "c0a14e10-2c8b-4a01-9a0d-1d2f00000003",
        "d0a14e10-2c8b-4a01-9a0d-1d2f00000004",
      ];

      // Without driver_id, origin, destination and vehicle_category still apply
      const noDriver = buildTravelAllowanceConditions({
        date_from: "2026-10-01",
        date_to: "2026-10-10",
        origin_id: [oId],
        destination_id: [destId],
        vehicle_category_id: [vId],
      });
      const compNoDriver = pgDialect.sqlToQuery(noDriver!);
      expect(compNoDriver.sql).not.toContain('"work_orders"."driver_id" in');
      expect(compNoDriver.sql).toContain('"work_orders"."origin_location_id" in');
      expect(compNoDriver.sql).toContain('"work_orders"."destination_location_id" in');
      expect(compNoDriver.sql).toContain('"vehicles"."vehicle_category_id" in');

      // With driver_id but without origin_id, destination_id is also applied
      const driverNoOrigin = buildTravelAllowanceConditions({
        date_from: "2026-10-01",
        date_to: "2026-10-10",
        driver_id: [dId],
        destination_id: [destId],
      });
      const compDriverNoOrigin = pgDialect.sqlToQuery(driverNoOrigin!);
      expect(compDriverNoOrigin.sql).toContain('"work_orders"."driver_id" in');
      expect(compDriverNoOrigin.sql).toContain('"work_orders"."destination_location_id" in');

      // Full cascade
      const full = buildTravelAllowanceConditions({
        date_from: "2026-10-01",
        date_to: "2026-10-10",
        driver_id: [dId],
        origin_id: [oId],
        destination_id: [destId],
        vehicle_category_id: [vId],
      });
      const compFull = pgDialect.sqlToQuery(full!);
      expect(compFull.sql).toContain('"work_orders"."driver_id" in');
      expect(compFull.sql).toContain('"work_orders"."origin_location_id" in');
      expect(compFull.sql).toContain('"work_orders"."destination_location_id" in');
      expect(compFull.sql).toContain('"vehicles"."vehicle_category_id" in');
    });
  });
});
