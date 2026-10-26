import { describe, it, expect } from "bun:test";
import {
  cascadeEntityFilters,
  purchaseHaulageCascade,
  purchaseMaterialCascade,
  saleHaulageCascade,
  saleMaterialCascade,
  travelAllowanceCascade,
} from "./reporting-cascade";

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
});
