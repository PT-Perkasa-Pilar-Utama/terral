import { describe, it, expect, mock, beforeEach } from "bun:test";
import { ValidationError } from "@/lib/errors";

let mockRows: Array<{ id: string; name: string }> = [];

mock.module("@/db/client", () => {
  const selectDistinctMock = () => {
    const queryMock = {
      from: () => queryMock,
      innerJoin: () => queryMock,
      leftJoin: () => queryMock,
      where: () => queryMock,
      orderBy: async () => mockRows,
    };
    return queryMock;
  };
  return { db: { selectDistinct: selectDistinctMock } };
});

import type { ReportType, FilterType, FilterOptionsQueryInput } from "./filter-options.schema";

const { filterOptionsService } = await import("./filter-options.service");
const { validateDateWindow, getTodayInJakarta } = await import("../reporting-date");

const [UUID_1, UUID_2, UUID_3] = [
  "11111111-1111-4111-8111-111111111111",
  "22222222-2222-4222-8222-222222222222",
  "33333333-3333-4333-8333-333333333333",
];
const BASE_DATES = { date_from: "2026-10-01", date_to: "2026-10-20" };

const call = (
  report: ReportType,
  filter: FilterType,
  extra: Partial<FilterOptionsQueryInput> = {},
) => filterOptionsService(report, { ...BASE_DATES, filter, ...extra });

describe("Reporting: Filter Options - Service & Cascading", () => {
  beforeEach(() => {
    mockRows = [];
  });

  describe("Date Window Validation", () => {
    it("validates date bounds and formats", () => {
      const today = getTodayInJakarta();
      const cases: [string, string, string][] = [
        ["2026-10-10", "2026-10-05", "Tanggal akhir tidak boleh lebih awal dari tanggal awal"],
        ["2026-08-01", "2026-10-05", "Rentang tanggal maksimal 62 hari"],
        ["2026-07-01", "2026-07-15", "Tanggal awal tidak boleh lebih dari 62 hari yang lalu"],
        ["invalid", "2026-10-13", "Format tanggal tidak valid (harus YYYY-MM-DD)"],
      ];
      for (const [from, to, msg] of cases) {
        expect(() => validateDateWindow(from, to, today)).toThrow(new ValidationError(msg));
      }
    });
  });

  describe("Validation of report and filter parameters", () => {
    it("rejects unknown report type", async () => {
      expect(call("unknown" as unknown as ReportType, "origin")).rejects.toThrow(
        new ValidationError("Jenis laporan tidak valid"),
      );
    });

    it("rejects filter not belonging to the specified report", async () => {
      expect(call("sale-material", "supplier" as unknown as FilterType)).rejects.toThrow(
        new ValidationError("Filter tidak valid untuk laporan ini"),
      );
      expect(call("purchase-haulage", "driver" as unknown as FilterType)).rejects.toThrow(
        new ValidationError("Filter tidak valid untuk laporan ini"),
      );
    });
  });

  describe("Cascading Gating Rules (Enabled / Disabled with empty list)", () => {
    describe("purchase-haulage cascade", () => {
      it("allows supplier without any ancestors", async () => {
        mockRows = [{ id: UUID_1, name: "PT Supplier" }];
        const res = await call("purchase-haulage", "supplier");
        expect(res.data).toHaveLength(1);
        expect(res.meta.total).toBe(1);
      });

      it("returns empty list for origin when supplier_id is missing (AC-R04.04)", async () => {
        const res = await call("purchase-haulage", "origin");
        expect(res.data).toEqual([]);
      });

      it("returns origin options when supplier_id is provided", async () => {
        mockRows = [{ id: UUID_2, name: "Lokasi BMI" }];
        const res = await call("purchase-haulage", "origin", { supplier_id: [UUID_1] });
        expect(res.data[0]?.name).toBe("Lokasi BMI");
      });

      it("returns empty list for destination and vehicle_category when ancestors missing", async () => {
        const [dest, veh] = await Promise.all([
          call("purchase-haulage", "destination", { supplier_id: [UUID_1] }),
          call("purchase-haulage", "vehicle_category", {
            supplier_id: [UUID_1],
            origin_id: [UUID_2],
          }),
        ]);
        expect(dest.data).toEqual([]);
        expect(veh.data).toEqual([]);
      });

      it("returns vehicle_category options when all ancestors are provided", async () => {
        mockRows = [{ id: UUID_3, name: "DT TRONTON" }];
        const res = await call("purchase-haulage", "vehicle_category", {
          supplier_id: [UUID_1],
          origin_id: [UUID_2],
          destination_id: [UUID_3],
        });
        expect(res.data[0]?.name).toBe("DT TRONTON");
      });
    });

    describe("purchase-material cascade", () => {
      it("allows origin without ancestors", async () => {
        mockRows = [{ id: UUID_1, name: "Pemasok Material" }];
        const res = await call("purchase-material", "origin");
        expect(res.data).toHaveLength(1);
      });

      it("returns empty list for material when origin_id missing, options when provided", async () => {
        const empty = await call("purchase-material", "material");
        expect(empty.data).toEqual([]);
        mockRows = [{ id: UUID_2, name: "PASIR" }];
        const withOrigin = await call("purchase-material", "material", { origin_id: [UUID_1] });
        expect(withOrigin.data[0]?.name).toBe("PASIR");
      });
    });

    describe("sale-material cascade", () => {
      it("allows customer without ancestors", async () => {
        mockRows = [{ id: UUID_1, name: "PT Customer" }];
        const res = await call("sale-material", "customer");
        expect(res.data).toHaveLength(1);
      });

      it("returns empty list for vehicle_category and material when customer_id is missing", async () => {
        const [veh, mat] = await Promise.all([
          call("sale-material", "vehicle_category"),
          call("sale-material", "material"),
        ]);
        expect(veh.data).toEqual([]);
        expect(mat.data).toEqual([]);
      });

      it("returns vehicle_category and material when customer_id is provided", async () => {
        mockRows = [{ id: UUID_2, name: "DT TRONTON" }];
        const veh = await call("sale-material", "vehicle_category", { customer_id: [UUID_1] });
        expect(veh.data).toHaveLength(1);
        mockRows = [{ id: UUID_3, name: "BATU KALI" }];
        const mat = await call("sale-material", "material", { customer_id: [UUID_1] });
        expect(mat.data).toHaveLength(1);
      });
    });

    describe("travel-allowance cascade", () => {
      it("allows driver without ancestors", async () => {
        mockRows = [{ id: UUID_1, name: "Ahmad Sopir" }];
        const res = await call("travel-allowance", "driver");
        expect(res.data).toHaveLength(1);
      });

      it("allows both vehicle_category and origin when driver_id is provided", async () => {
        mockRows = [{ id: UUID_2, name: "DT TRONTON" }];
        const veh = await call("travel-allowance", "vehicle_category", { driver_id: [UUID_1] });
        expect(veh.data).toHaveLength(1);
        mockRows = [{ id: UUID_3, name: "Lokasi Asal" }];
        const orig = await call("travel-allowance", "origin", { driver_id: [UUID_1] });
        expect(orig.data).toHaveLength(1);
      });

      it("returns destination only when both driver_id and origin_id provided", async () => {
        const empty = await call("travel-allowance", "destination", { driver_id: [UUID_1] });
        expect(empty.data).toEqual([]);
        mockRows = [{ id: UUID_2, name: "Lokasi Tujuan" }];
        const withBoth = await call("travel-allowance", "destination", {
          driver_id: [UUID_1],
          origin_id: [UUID_3],
        });
        expect(withBoth.data).toHaveLength(1);
      });
    });
  });

  describe("Tokenized search and soft-delete suffix normalization", () => {
    it("strips soft delete _d_<timestamp> suffix from names", async () => {
      mockRows = [{ id: UUID_1, name: "SUPPLIER LAMA_d_1729000000" }];
      const res = await call("purchase-haulage", "supplier");
      expect(res.data[0]?.name).toBe("SUPPLIER LAMA");
    });
  });
});
