import { describe, it, expect, mock, beforeEach } from "bun:test";
import { NextRequest } from "next/server";
import { PgDialect } from "drizzle-orm/pg-core";
import { ValidationError } from "@/lib/errors";
import { ALL_PURCHASE_MATERIAL_COLUMNS } from "./purchase-material.schema";
import { computePurchaseMaterialVisibleColumns } from "./purchase-material.service";

const pgDialect = new PgDialect();

let mockRows: Array<Record<string, unknown>> = [];
let mockAggregates = {
  totalCount: 0,
  sumQtyTon: "0",
  sumQtyM3: "0",
};

// Mock @/db/client
mock.module("@/db/client", () => {
  const selectMock = (fields: unknown) => {
    const isAgg = fields && typeof fields === "object" && "totalCount" in fields;

    const queryMock = {
      from: () => queryMock,
      innerJoin: () => queryMock,
      leftJoin: () => queryMock,
      where: () => {
        if (isAgg) {
          return Promise.resolve([mockAggregates]);
        }
        return queryMock;
      },
      orderBy: () => queryMock,
      limit: () => queryMock,
      offset: async () => {
        return mockRows;
      },
    };

    return queryMock;
  };

  return {
    db: {
      select: selectMock,
    },
  };
});

const { purchaseMaterialService } = await import("./purchase-material.service");
const { purchaseMaterialHandler } = await import("./purchase-material.handler");
const { buildPurchaseMaterialConditions } =
  await import("../reporting-repository-impl/purchase-material.queries");
const { validateDateWindow, getTodayInJakarta } = await import("../reporting-date");

describe("Reporting: Purchase Material", () => {
  beforeEach(() => {
    mockRows = [];
    mockAggregates = {
      totalCount: 0,
      sumQtyTon: "0",
      sumQtyM3: "0",
    };
  });

  describe("Date Window Validation", () => {
    it("throws ValidationError when date_to is before date_from (AC-R09.05)", () => {
      expect(() => {
        validateDateWindow("2026-10-10", "2026-10-05", "2026-10-13");
      }).toThrow(new ValidationError("Tanggal akhir tidak boleh lebih awal dari tanggal awal"));
    });

    it("throws ValidationError when date range exceeds 62 days", () => {
      expect(() => {
        validateDateWindow("2026-08-01", "2026-10-05", "2026-10-13");
      }).toThrow(new ValidationError("Rentang tanggal maksimal 62 hari"));
    });

    it("throws ValidationError when date_from is more than 62 days before today", () => {
      expect(() => {
        validateDateWindow("2026-07-31", "2026-08-15", "2026-10-13");
      }).toThrow(new ValidationError("Tanggal awal tidak boleh lebih dari 62 hari yang lalu"));
    });

    it("accepts valid date window within 62 days (AC-R09.03)", () => {
      expect(() => {
        validateDateWindow("2026-08-12", "2026-10-12", "2026-10-13");
      }).not.toThrow();
    });

    it("accepts single day range where date_from equals date_to (AC-R09.04)", () => {
      expect(() => {
        validateDateWindow("2026-09-30", "2026-09-30", "2026-10-13");
      }).not.toThrow();
    });

    it("throws ValidationError for malformed date formats", () => {
      expect(() => {
        validateDateWindow("not-a-date", "2026-10-13", "2026-10-13");
      }).toThrow(new ValidationError("Format tanggal tidak valid (harus YYYY-MM-DD)"));

      expect(() => {
        validateDateWindow("2026-10-01", "13-10-2026", "2026-10-13");
      }).toThrow(new ValidationError("Format tanggal tidak valid (harus YYYY-MM-DD)"));
    });
  });

  describe("Column Auto-Hide Rules (MRTM TRM_HID_009 to TRM_HID_012)", () => {
    it("shows all columns when no filters are set (TRM_HID_012)", () => {
      const visible = computePurchaseMaterialVisibleColumns({});
      expect(visible).toEqual([...ALL_PURCHASE_MATERIAL_COLUMNS]);
      expect(visible).toContain("nama_pemasok");
      expect(visible).toContain("nama_material");
      expect(visible).toContain("nopol");
      expect(visible).toContain("no_do_bds");
      expect(visible).toContain("no_sj_bds");
    });

    it("shows all columns when both filters have multiple values (TRM_HID_012)", () => {
      const visible = computePurchaseMaterialVisibleColumns({
        origin_id: ["11111111-1111-1111-1111-111111111111", "22222222-2222-2222-2222-222222222222"],
        material_id: [
          "33333333-3333-3333-3333-333333333333",
          "44444444-4444-4444-4444-444444444444",
        ],
      });
      expect(visible).toEqual([...ALL_PURCHASE_MATERIAL_COLUMNS]);
    });

    it("hides nama_pemasok and nama_material when both have exactly 1 value (TRM_HID_009)", () => {
      const visible = computePurchaseMaterialVisibleColumns({
        origin_id: ["11111111-1111-1111-1111-111111111111"],
        material_id: ["33333333-3333-3333-3333-333333333333"],
      });

      expect(visible).not.toContain("nama_pemasok");
      expect(visible).not.toContain("nama_material");
      expect(visible).toContain("nopol");
      expect(visible).toContain("no_do_bds");
      expect(visible).toContain("no_sj_bds");
      expect(visible).toContain("qty_ton");
      expect(visible).toContain("qty_m3");
    });

    it("hides nama_pemasok, keeps nama_material when origin has 1 value and material has multiple (TRM_HID_010)", () => {
      const visible = computePurchaseMaterialVisibleColumns({
        origin_id: ["11111111-1111-1111-1111-111111111111"],
        material_id: [
          "33333333-3333-3333-3333-333333333333",
          "44444444-4444-4444-4444-444444444444",
        ],
      });

      expect(visible).not.toContain("nama_pemasok");
      expect(visible).toContain("nama_material");
      expect(visible).toContain("nopol");
      expect(visible).toContain("no_do_bds");
    });

    it("hides nama_material, keeps nama_pemasok when material has 1 value and origin has multiple (TRM_HID_011)", () => {
      const visible = computePurchaseMaterialVisibleColumns({
        origin_id: ["11111111-1111-1111-1111-111111111111", "22222222-2222-2222-2222-222222222222"],
        material_id: ["33333333-3333-3333-3333-333333333333"],
      });

      expect(visible).toContain("nama_pemasok");
      expect(visible).not.toContain("nama_material");
      expect(visible).toContain("nopol");
      expect(visible).toContain("no_do_bds");
    });
  });

  describe("Service execution", () => {
    it("returns paginated report rows, computed totals, and visible columns", async () => {
      const today = getTodayInJakarta();
      mockRows = [
        {
          id: "11112222-3333-4444-5555-666677770001",
          orderDate: today,
          deliveryOrderNumber: "DO-5001",
          deliveryNoteNumber: "SJ-1001",
          plateNumber: "B 9123 XYZ",
          originLocationName: "BMI, PT",
          materialName: "SPLIT 5-25 EX BMI",
          loadingVolumeTons: "35.000",
          loadingVolumeM3: "25.000",
        },
      ];
      mockAggregates = {
        totalCount: 1,
        sumQtyTon: "35.000",
        sumQtyM3: "25.000",
      };

      const result = await purchaseMaterialService({
        date_from: today,
        date_to: today,
        page: 1,
        sort: "tanggal",
        order: "asc",
      });

      expect(result.success).toBe(true);
      expect(result.meta.page).toBe(1);
      expect(result.meta.limit).toBe(10);
      expect(result.meta.total).toBe(1);
      expect(result.data).toHaveLength(1);

      const row = result.data[0];
      expect(row?.no).toBe(1);
      expect(row?.tanggal).toBe(today);
      expect(row?.nama_pemasok).toBe("BMI, PT");
      expect(row?.no_do_bds).toBe("DO-5001");
      expect(row?.no_sj_bds).toBe("SJ-1001");
      expect(row?.nopol).toBe("B 9123 XYZ");
      expect(row?.nama_material).toBe("SPLIT 5-25 EX BMI");
      expect(row?.qty_ton).toBe("35.000");
      expect(row?.qty_m3).toBe("25.000");
      expect(row?.harsat).toBeNull();
      expect(row?.dpp).toBeNull();
      expect(row?.ppn).toBeNull();
      expect(row?.total).toBeNull();

      expect(result.totals.qty_ton).toBe("35.000");
      expect(result.totals.qty_m3).toBe("25.000");
      expect(result.totals.dpp).toBeNull();
      expect(result.totals.ppn).toBeNull();
      expect(result.totals.total).toBeNull();

      expect(result.visible_columns).toEqual([...ALL_PURCHASE_MATERIAL_COLUMNS]);
    });

    it("calculates sequential row number correctly on subsequent pages", async () => {
      const today = getTodayInJakarta();
      mockRows = [
        {
          id: "11112222-3333-4444-5555-666677770011",
          orderDate: today,
          deliveryOrderNumber: "DO-5011",
          deliveryNoteNumber: "SJ-1011",
          plateNumber: "B 1234 ABC",
          originLocationName: "TBM, PT",
          materialName: "PASIR 0-5",
          loadingVolumeTons: "30.000",
          loadingVolumeM3: "20.000",
        },
      ];
      mockAggregates = {
        totalCount: 15,
        sumQtyTon: "450.000",
        sumQtyM3: "300.000",
      };

      const result = await purchaseMaterialService({
        date_from: today,
        date_to: today,
        page: 2,
        sort: "tanggal",
        order: "asc",
      });

      expect(result.data).toHaveLength(1);
      expect(result.data[0]?.no).toBe(11);
    });

    it("handles empty results cleanly with zero totals and empty data array", async () => {
      const today = getTodayInJakarta();
      mockRows = [];
      mockAggregates = {
        totalCount: 0,
        sumQtyTon: "0",
        sumQtyM3: "0",
      };

      const result = await purchaseMaterialService({
        date_from: today,
        date_to: today,
        page: 1,
        sort: "tanggal",
        order: "asc",
      });

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(0);
      expect(result.meta.total).toBe(0);
      expect(result.totals.qty_ton).toBe("0.000");
      expect(result.totals.qty_m3).toBe("0.000");
    });
  });

  describe("Handler validation", () => {
    it.each(["tanggal", "no_do_bds", "no_sj_bds", "qty_ton", "qty_m3"])(
      "accepts whitelisted non-relational sort column '%s'",
      async (col) => {
        const today = getTodayInJakarta();
        const req = new NextRequest(
          `http://localhost:3000/api/v1/reporting/purchase-material?date_from=${today}&date_to=${today}&sort=${col}`,
        );

        const res = await purchaseMaterialHandler(req);
        expect(res.status).toBe(200);
      },
    );

    it.each(["nama_pemasok", "nama_material", "nopol"])(
      "rejects sorting on relational column '%s' with ValidationError",
      async (col) => {
        const today = getTodayInJakarta();
        const req = new NextRequest(
          `http://localhost:3000/api/v1/reporting/purchase-material?date_from=${today}&date_to=${today}&sort=${col}`,
        );

        await expect(purchaseMaterialHandler(req)).rejects.toThrow(
          new ValidationError("Kolom pengurutan tidak valid"),
        );
      },
    );

    it.each(["harsat", "dpp", "ppn", "total"])(
      "rejects sorting on unsourced financial column '%s' with ValidationError",
      async (col) => {
        const today = getTodayInJakarta();
        const req = new NextRequest(
          `http://localhost:3000/api/v1/reporting/purchase-material?date_from=${today}&date_to=${today}&sort=${col}`,
        );

        await expect(purchaseMaterialHandler(req)).rejects.toThrow(
          new ValidationError("Kolom pengurutan tidak valid"),
        );
      },
    );

    it("rejects request missing date_from with ValidationError", async () => {
      const today = getTodayInJakarta();
      const req = new NextRequest(
        `http://localhost:3000/api/v1/reporting/purchase-material?date_to=${today}`,
      );

      await expect(purchaseMaterialHandler(req)).rejects.toThrow(
        new ValidationError("Data filter tidak valid"),
      );
    });

    it("rejects request missing date_to with ValidationError", async () => {
      const today = getTodayInJakarta();
      const req = new NextRequest(
        `http://localhost:3000/api/v1/reporting/purchase-material?date_from=${today}`,
      );

      await expect(purchaseMaterialHandler(req)).rejects.toThrow(
        new ValidationError("Data filter tidak valid"),
      );
    });

    it("accepts valid origin_id and material_id query parameters", async () => {
      const today = getTodayInJakarta();
      const originId = "c0a14e10-2c8b-4a01-9a0d-1d2f00000001";
      const materialId = "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001";
      const req = new NextRequest(
        `http://localhost:3000/api/v1/reporting/purchase-material?date_from=${today}&date_to=${today}&origin_id=${originId}&material_id=${materialId}`,
      );

      const res = await purchaseMaterialHandler(req);
      expect(res.status).toBe(200);
    });
  });

  describe("Query Conditions & Cascading Scope", () => {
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

    it("ignores material_id when parent origin_id is not set (cascade rule)", () => {
      const materialId = "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001";
      const sqlConditions = buildPurchaseMaterialConditions({
        date_from: "2026-10-01",
        date_to: "2026-10-10",
        material_id: [materialId],
      });

      expect(sqlConditions).toBeDefined();
      const compiled = pgDialect.sqlToQuery(sqlConditions!);
      expect(compiled.sql).not.toContain('"work_orders"."material_id" in');
      expect(compiled.params).not.toContain(materialId);
    });

    it("includes material_id filter when parent origin_id is set", () => {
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
});
