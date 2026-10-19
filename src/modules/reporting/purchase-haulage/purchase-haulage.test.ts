import { describe, it, expect, mock, beforeEach } from "bun:test";
import { NextRequest } from "next/server";
import { ValidationError } from "@/lib/errors";
import { ALL_PURCHASE_HAULAGE_COLUMNS } from "./purchase-haulage.schema";
import { computePurchaseHaulageVisibleColumns } from "./purchase-haulage.service";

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

const { purchaseHaulageService } = await import("./purchase-haulage.service");
const { purchaseHaulageHandler } = await import("./purchase-haulage.handler");
const { validateDateWindow, getTodayInJakarta } = await import("../reporting-date");

describe("Reporting: Purchase Haulage", () => {
  beforeEach(() => {
    mockRows = [];
    mockAggregates = {
      totalCount: 0,
      sumQtyTon: "0",
      sumQtyM3: "0",
    };
  });

  describe("Date Window Validation", () => {
    const today = getTodayInJakarta();

    it("throws ValidationError when date_to is before date_from (AC-R03.05)", () => {
      expect(() => {
        validateDateWindow("2026-10-10", "2026-10-05", today);
      }).toThrow(new ValidationError("Tanggal akhir tidak boleh lebih awal dari tanggal awal"));
    });

    it("throws ValidationError when date range exceeds 62 days", () => {
      expect(() => {
        validateDateWindow("2026-08-01", "2026-10-15", "2026-10-15");
      }).toThrow(new ValidationError("Rentang tanggal maksimal 62 hari"));
    });

    it("throws ValidationError when date_from is more than 62 days before today", () => {
      expect(() => {
        validateDateWindow("2026-07-01", "2026-07-20", "2026-10-19");
      }).toThrow(new ValidationError("Tanggal awal tidak boleh lebih dari 62 hari yang lalu"));
    });

    it("accepts valid date window within 62 days", () => {
      expect(() => {
        validateDateWindow("2026-10-01", "2026-10-15", "2026-10-19");
      }).not.toThrow();
    });

    it("accepts single day range where date_from equals date_to", () => {
      expect(() => {
        validateDateWindow("2026-10-15", "2026-10-15", "2026-10-19");
      }).not.toThrow();
    });

    it("throws ValidationError for malformed date formats", () => {
      expect(() => {
        validateDateWindow("invalid-date", "2026-10-15", today);
      }).toThrow(new ValidationError("Format tanggal tidak valid (harus YYYY-MM-DD)"));
    });
  });

  describe("Column Auto-Hide Rules (MRTM TRM_HID_001 to TRM_HID_008)", () => {
    const sup1 = "c0a14e10-2c8b-4a01-9a0d-1d2f00000001";
    const sup2 = "c0a14e10-2c8b-4a01-9a0d-1d2f00000002";
    const orig1 = "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001";
    const orig2 = "d2a4e10f-2c8b-4a01-9a0d-1d2f00002002";
    const dest1 = "d2a4e10f-2c8b-4a01-9a0d-1d2f00003001";
    const dest2 = "d2a4e10f-2c8b-4a01-9a0d-1d2f00003002";

    it("shows all columns when no filters are set (TRM_HID_008)", () => {
      const cols = computePurchaseHaulageVisibleColumns({});
      expect(cols).toEqual([...ALL_PURCHASE_HAULAGE_COLUMNS]);
    });

    it("hides nama_pemasok, asal, and tujuan when all three have exactly 1 value (TRM_HID_001)", () => {
      const cols = computePurchaseHaulageVisibleColumns({
        supplier_id: [sup1],
        origin_id: [orig1],
        destination_id: [dest1],
      });
      expect(cols).not.toContain("nama_pemasok");
      expect(cols).not.toContain("asal");
      expect(cols).not.toContain("tujuan");
      expect(cols).toContain("nopol");
      expect(cols).toContain("no_sj_bds");
    });

    it("hides nama_pemasok and asal, keeps tujuan when destination has multiple (TRM_HID_002)", () => {
      const cols = computePurchaseHaulageVisibleColumns({
        supplier_id: [sup1],
        origin_id: [orig1],
        destination_id: [dest1, dest2],
      });
      expect(cols).not.toContain("nama_pemasok");
      expect(cols).not.toContain("asal");
      expect(cols).toContain("tujuan");
    });

    it("hides nama_pemasok and tujuan, keeps asal when origin has multiple (TRM_HID_003)", () => {
      const cols = computePurchaseHaulageVisibleColumns({
        supplier_id: [sup1],
        origin_id: [orig1, orig2],
        destination_id: [dest1],
      });
      expect(cols).not.toContain("nama_pemasok");
      expect(cols).toContain("asal");
      expect(cols).not.toContain("tujuan");
    });

    it("hides only nama_pemasok when origin and destination have multiple (TRM_HID_004)", () => {
      const cols = computePurchaseHaulageVisibleColumns({
        supplier_id: [sup1],
        origin_id: [orig1, orig2],
        destination_id: [dest1, dest2],
      });
      expect(cols).not.toContain("nama_pemasok");
      expect(cols).toContain("asal");
      expect(cols).toContain("tujuan");
    });

    it("hides asal and tujuan when supplier has multiple but origin and destination have 1 (TRM_HID_005)", () => {
      const cols = computePurchaseHaulageVisibleColumns({
        supplier_id: [sup1, sup2],
        origin_id: [orig1],
        destination_id: [dest1],
      });
      expect(cols).toContain("nama_pemasok");
      expect(cols).not.toContain("asal");
      expect(cols).not.toContain("tujuan");
    });

    it("hides only asal when origin has 1 but supplier and destination have multiple (TRM_HID_006)", () => {
      const cols = computePurchaseHaulageVisibleColumns({
        supplier_id: [sup1, sup2],
        origin_id: [orig1],
        destination_id: [dest1, dest2],
      });
      expect(cols).toContain("nama_pemasok");
      expect(cols).not.toContain("asal");
      expect(cols).toContain("tujuan");
    });

    it("hides only tujuan when destination has 1 but supplier and origin have multiple (TRM_HID_007)", () => {
      const cols = computePurchaseHaulageVisibleColumns({
        supplier_id: [sup1, sup2],
        origin_id: [orig1, orig2],
        destination_id: [dest1],
      });
      expect(cols).toContain("nama_pemasok");
      expect(cols).toContain("asal");
      expect(cols).not.toContain("tujuan");
    });
  });

  describe("Service execution", () => {
    it("returns paginated report rows, computed totals, and visible columns", async () => {
      const today = getTodayInJakarta();
      mockRows = [
        {
          id: "11112222-3333-4444-5555-666677770001",
          orderDate: today,
          deliveryNoteNumber: "SJ-1001",
          plateNumber: "B 9123 XYZ",
          supplierName: "TARABATUH MANUNGGAL, PT",
          originName: "BMI",
          destinationName: "PBI A",
          materialName: "PASIR 0-5",
          loadingVolumeTons: "35.000",
          loadingVolumeM3: "25.000",
        },
      ];
      mockAggregates = {
        totalCount: 1,
        sumQtyTon: "35.000",
        sumQtyM3: "25.000",
      };

      const result = await purchaseHaulageService({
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
      expect(row?.nama_pemasok).toBe("TARABATUH MANUNGGAL, PT");
      expect(row?.asal).toBe("BMI");
      expect(row?.tujuan).toBe("PBI A");
      expect(row?.no_sj_bds).toBe("SJ-1001");
      expect(row?.nopol).toBe("B 9123 XYZ");
      expect(row?.nama_material).toBe("PASIR 0-5");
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
    });

    it("calculates sequential row number correctly on subsequent pages", async () => {
      const today = getTodayInJakarta();
      mockRows = [
        {
          id: "11112222-3333-4444-5555-666677770002",
          orderDate: today,
          deliveryNoteNumber: "SJ-1002",
          plateNumber: "B 9999 ABC",
          supplierName: "BMI, PT",
          originName: "QUARRY",
          destinationName: "PLANT",
          materialName: "SPLIT",
          loadingVolumeTons: "12.000",
          loadingVolumeM3: "8.000",
        },
      ];
      mockAggregates = {
        totalCount: 25,
        sumQtyTon: "300.000",
        sumQtyM3: "200.000",
      };

      const result = await purchaseHaulageService({
        date_from: today,
        date_to: today,
        page: 3,
        sort: "tanggal",
        order: "asc",
      });

      expect(result.meta.page).toBe(3);
      expect(result.data[0]?.no).toBe(21);
    });

    it("handles empty results cleanly with zero totals and empty data array", async () => {
      const today = getTodayInJakarta();
      mockRows = [];
      mockAggregates = {
        totalCount: 0,
        sumQtyTon: "0",
        sumQtyM3: "0",
      };

      const result = await purchaseHaulageService({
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
    it("rejects sorting on a relational column with ValidationError", async () => {
      const today = getTodayInJakarta();
      const req = new NextRequest(
        `http://localhost:3000/api/v1/reporting/purchase-haulage?date_from=${today}&date_to=${today}&sort=nama_pemasok`,
      );

      await expect(purchaseHaulageHandler(req)).rejects.toThrow(
        new ValidationError("Kolom pengurutan tidak valid"),
      );
    });

    it.each(["harsat", "dpp", "ppn", "total"])(
      "rejects sorting on unsourced financial column '%s' with ValidationError",
      async (col) => {
        const today = getTodayInJakarta();
        const req = new NextRequest(
          `http://localhost:3000/api/v1/reporting/purchase-haulage?date_from=${today}&date_to=${today}&sort=${col}`,
        );

        await expect(purchaseHaulageHandler(req)).rejects.toThrow(
          new ValidationError("Kolom pengurutan tidak valid"),
        );
      },
    );

    it("rejects request missing date_from with ValidationError", async () => {
      const today = getTodayInJakarta();
      const req = new NextRequest(
        `http://localhost:3000/api/v1/reporting/purchase-haulage?date_to=${today}`,
      );

      await expect(purchaseHaulageHandler(req)).rejects.toThrow(
        new ValidationError("Data filter tidak valid"),
      );
    });

    it("rejects request missing date_to with ValidationError", async () => {
      const today = getTodayInJakarta();
      const req = new NextRequest(
        `http://localhost:3000/api/v1/reporting/purchase-haulage?date_from=${today}`,
      );

      await expect(purchaseHaulageHandler(req)).rejects.toThrow(
        new ValidationError("Data filter tidak valid"),
      );
    });
  });
});
