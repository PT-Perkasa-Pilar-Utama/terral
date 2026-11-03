import { describe, it, expect } from "bun:test";
import {
  FILTER_PARAM_TO_TYPE,
  NARROWING_FILTERS_PER_REPORT_FILTER,
  REQUIRED_ANCESTORS_PER_REPORT_FILTER,
  VALID_FILTERS_PER_REPORT,
  cascadeEntityFilters,
  purchaseHaulageCascade,
  purchaseMaterialCascade,
  saleHaulageCascade,
  saleMaterialCascade,
  travelAllowanceCascade,
} from "./reporting-cascade";
import type { FilterParamKey, FilterType } from "./reporting-cascade";
import type { ReportType } from "./reporting.schema";

const ID_A = ["11111111-1111-4111-8111-111111111111"];
const ID_B = ["22222222-2222-4222-8222-222222222222"];
const ID_C = ["33333333-3333-4333-8333-333333333333"];

describe("Reporting: cascading entity filters", () => {
  describe("purchaseHaulageCascade", () => {
    it("ignores origin, destination and vehicle category when no supplier is selected", () => {
      const applied = purchaseHaulageCascade({
        origin_id: ID_A,
        destination_id: ID_B,
        vehicle_category_id: ID_C,
      });

      expect(applied.origin_id).toBeUndefined();
      expect(applied.destination_id).toBeUndefined();
      expect(applied.vehicle_category_id).toBeUndefined();
    });

    it("honors origin under a selected supplier", () => {
      const applied = purchaseHaulageCascade({ supplier_id: ID_A, origin_id: ID_B });

      expect(applied.origin_id).toEqual(ID_B);
    });

    it("ignores destination when no origin is selected", () => {
      const applied = purchaseHaulageCascade({ supplier_id: ID_A, destination_id: ID_B });

      expect(applied.destination_id).toBeUndefined();
    });

    it("honors the full chain once every parent is selected", () => {
      const applied = purchaseHaulageCascade({
        supplier_id: ID_A,
        origin_id: ID_A,
        destination_id: ID_B,
        vehicle_category_id: ID_C,
      });

      expect(applied.vehicle_category_id).toEqual(ID_C);
    });

    it("treats an empty selection as no selection", () => {
      const applied = purchaseHaulageCascade({ supplier_id: [], origin_id: ID_B });

      expect(applied.supplier_id).toBeUndefined();
      expect(applied.origin_id).toBeUndefined();
    });
  });

  describe("saleHaulageCascade", () => {
    it("ignores origin when no customer is selected", () => {
      const applied = saleHaulageCascade({ origin_id: ID_A });

      expect(applied.origin_id).toBeUndefined();
    });
  });

  describe("saleMaterialCascade", () => {
    it("honors vehicle category and material only under a selected customer", () => {
      const withoutCustomer = saleMaterialCascade({
        vehicle_category_id: ID_A,
        material_id: ID_B,
      });
      const withCustomer = saleMaterialCascade({
        customer_id: ID_C,
        vehicle_category_id: ID_A,
        material_id: ID_B,
      });

      expect(withoutCustomer.vehicle_category_id).toBeUndefined();
      expect(withoutCustomer.material_id).toBeUndefined();
      expect(withCustomer.vehicle_category_id).toEqual(ID_A);
      expect(withCustomer.material_id).toEqual(ID_B);
    });
  });

  describe("purchaseMaterialCascade", () => {
    it("honors material only under a selected origin", () => {
      const withoutOrigin = purchaseMaterialCascade({ material_id: ID_B });
      const withOrigin = purchaseMaterialCascade({ origin_id: ID_A, material_id: ID_B });

      expect(withoutOrigin.material_id).toBeUndefined();
      expect(withOrigin.material_id).toEqual(ID_B);
    });
  });

  describe("travelAllowanceCascade", () => {
    it("honors origin and vehicle category under a selected driver, destination under origin", () => {
      const applied = travelAllowanceCascade({
        driver_id: ID_A,
        origin_id: ID_B,
        destination_id: ID_C,
        vehicle_category_id: ID_A,
      });
      const noOrigin = travelAllowanceCascade({ driver_id: ID_A, destination_id: ID_C });

      expect(applied.origin_id).toEqual(ID_B);
      expect(applied.destination_id).toEqual(ID_C);
      expect(applied.vehicle_category_id).toEqual(ID_A);
      expect(noOrigin.destination_id).toBeUndefined();
    });

    it("ignores vehicle category when no driver is selected", () => {
      const applied = travelAllowanceCascade({ vehicle_category_id: ID_A, origin_id: ID_B });

      expect(applied.vehicle_category_id).toBeUndefined();
      expect(applied.origin_id).toBeUndefined();
    });
  });

  describe("cascadeEntityFilters", () => {
    it("applies the chain of the report it is given", () => {
      const applied = cascadeEntityFilters("purchase-material", {
        material_id: ID_B,
        vehicle_category_id: ID_C,
      });

      expect(applied.material_id).toBeUndefined();
      expect(applied.vehicle_category_id).toBeUndefined();
    });
  });

  describe("NARROWING_FILTERS_PER_REPORT_FILTER (dropdown options match report rows)", () => {
    it("makes travel-allowance origin and destination options honor vehicle category, and vehicle category honor origin", () => {
      const rules = NARROWING_FILTERS_PER_REPORT_FILTER["travel-allowance"];

      expect(rules.origin).toEqual(["vehicle_category_id"]);
      expect(rules.destination).toEqual(["vehicle_category_id"]);
      expect(rules.vehicle_category).toEqual(["origin_id"]);
      expect(rules.driver).toBeUndefined();
    });

    it("makes sale-material material and vehicle category options honor each other", () => {
      const rules = NARROWING_FILTERS_PER_REPORT_FILTER["sale-material"];

      expect(rules.material).toEqual(["vehicle_category_id"]);
      expect(rules.vehicle_category).toEqual(["material_id"]);
      expect(rules.customer).toBeUndefined();
    });

    it("defines no extra narrowing for the other reports", () => {
      const others: ReportType[] = ["purchase-haulage", "purchase-material", "sale-haulage"];

      for (const report of others) {
        expect(NARROWING_FILTERS_PER_REPORT_FILTER[report]).toEqual({});
      }
    });

    it("only narrows valid filters, never by the filter's own param or its required ancestors", () => {
      const reports = Object.keys(NARROWING_FILTERS_PER_REPORT_FILTER) as ReportType[];

      for (const report of reports) {
        const rules = NARROWING_FILTERS_PER_REPORT_FILTER[report];
        for (const [filterType, narrowing] of Object.entries(rules) as [
          FilterType,
          readonly FilterParamKey[],
        ][]) {
          expect(VALID_FILTERS_PER_REPORT[report]).toContain(filterType);

          const required = REQUIRED_ANCESTORS_PER_REPORT_FILTER[report][filterType] ?? [];
          for (const param of narrowing) {
            expect(FILTER_PARAM_TO_TYPE[param]).not.toBe(filterType);
            expect(required).not.toContain(param);
          }
        }
      }
    });

    it("only narrows by filters the report cascade also honors for the same selection", () => {
      // If the options applied a filter that the report drops (its own ancestors
      // unmet), the dropdown would hide values the report still returns.
      const reports = Object.keys(NARROWING_FILTERS_PER_REPORT_FILTER) as ReportType[];

      for (const report of reports) {
        const rules = NARROWING_FILTERS_PER_REPORT_FILTER[report];
        for (const [filterType, narrowing] of Object.entries(rules) as [
          FilterType,
          readonly FilterParamKey[],
        ][]) {
          const targetRequired = REQUIRED_ANCESTORS_PER_REPORT_FILTER[report][filterType] ?? [];
          for (const param of narrowing) {
            const narrowingType = FILTER_PARAM_TO_TYPE[param];
            const narrowingRequired =
              REQUIRED_ANCESTORS_PER_REPORT_FILTER[report][narrowingType] ?? [];
            for (const ancestor of narrowingRequired) {
              expect(targetRequired).toContain(ancestor);
            }
          }
        }
      }
    });
  });
});
