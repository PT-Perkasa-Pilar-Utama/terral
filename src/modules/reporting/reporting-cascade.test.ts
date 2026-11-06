import { describe, it, expect } from "bun:test";
import {
  cascadeEntityFilters,
  purchaseHaulageCascade,
  purchaseMaterialCascade,
  resolveAllowedNarrowingParams,
  saleHaulageCascade,
  saleMaterialCascade,
  travelAllowanceCascade,
} from "./reporting-cascade";

const ID_A = ["11111111-1111-4111-8111-111111111111"];
const ID_B = ["22222222-2222-4222-8222-222222222222"];
const ID_C = ["33333333-3333-4333-8333-333333333333"];

describe("Reporting: cascading entity filters", () => {
  describe("purchaseHaulageCascade", () => {
    it("honors the origin when no supplier is selected", () => {
      const applied = purchaseHaulageCascade({ origin_id: ID_A });

      expect(applied.origin_id).toEqual(ID_A);
    });

    it("honors origin under a selected supplier", () => {
      const applied = purchaseHaulageCascade({ supplier_id: ID_A, origin_id: ID_B });

      expect(applied.origin_id).toEqual(ID_B);
    });

    it("ignores destination when no origin is selected", () => {
      const applied = purchaseHaulageCascade({ supplier_id: ID_A, destination_id: ID_B });

      expect(applied.destination_id).toBeUndefined();
    });

    it("ignores vehicle category until origin and destination are selected", () => {
      const applied = purchaseHaulageCascade({
        supplier_id: ID_A,
        origin_id: ID_B,
        vehicle_category_id: ID_C,
      });

      expect(applied.vehicle_category_id).toBeUndefined();
    });

    it("honors the chain from the origin even without a supplier", () => {
      const applied = purchaseHaulageCascade({
        origin_id: ID_A,
        destination_id: ID_B,
        vehicle_category_id: ID_C,
      });

      expect(applied.origin_id).toEqual(ID_A);
      expect(applied.destination_id).toEqual(ID_B);
      expect(applied.vehicle_category_id).toEqual(ID_C);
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
      expect(applied.origin_id).toEqual(ID_B);
    });
  });

  describe("saleHaulageCascade", () => {
    it("honors origin when no customer is selected", () => {
      const applied = saleHaulageCascade({ origin_id: ID_A });

      expect(applied.origin_id).toEqual(ID_A);
    });

    it("ignores destination when no origin is selected", () => {
      const applied = saleHaulageCascade({ customer_id: ID_A, destination_id: ID_B });

      expect(applied.destination_id).toBeUndefined();
    });
  });

  describe("saleMaterialCascade", () => {
    it("honors vehicle category and material with or without a selected customer", () => {
      const withoutCustomer = saleMaterialCascade({
        vehicle_category_id: ID_A,
        material_id: ID_B,
      });
      const withCustomer = saleMaterialCascade({
        customer_id: ID_C,
        vehicle_category_id: ID_A,
        material_id: ID_B,
      });

      expect(withoutCustomer.vehicle_category_id).toEqual(ID_A);
      expect(withoutCustomer.material_id).toEqual(ID_B);
      expect(withCustomer.vehicle_category_id).toEqual(ID_A);
      expect(withCustomer.material_id).toEqual(ID_B);
    });
  });

  describe("purchaseMaterialCascade", () => {
    it("honors material with or without a selected origin", () => {
      const withoutOrigin = purchaseMaterialCascade({ material_id: ID_B });
      const withOrigin = purchaseMaterialCascade({ origin_id: ID_A, material_id: ID_B });

      expect(withoutOrigin.material_id).toEqual(ID_B);
      expect(withOrigin.material_id).toEqual(ID_B);
    });
  });

  describe("travelAllowanceCascade", () => {
    it("honors origin and vehicle category with or without a selected driver", () => {
      const withoutDriver = travelAllowanceCascade({
        vehicle_category_id: ID_A,
        origin_id: ID_B,
      });
      const withDriver = travelAllowanceCascade({
        driver_id: ID_A,
        origin_id: ID_B,
        vehicle_category_id: ID_A,
      });

      expect(withoutDriver.vehicle_category_id).toEqual(ID_A);
      expect(withoutDriver.origin_id).toEqual(ID_B);
      expect(withDriver.vehicle_category_id).toEqual(ID_A);
      expect(withDriver.origin_id).toEqual(ID_B);
    });

    it("honors destination only under a selected origin", () => {
      const withOrigin = travelAllowanceCascade({
        driver_id: ID_A,
        origin_id: ID_B,
        destination_id: ID_C,
      });
      const noOrigin = travelAllowanceCascade({ driver_id: ID_A, destination_id: ID_C });

      expect(withOrigin.destination_id).toEqual(ID_C);
      expect(noOrigin.destination_id).toBeUndefined();
    });
  });

  describe("cascadeEntityFilters", () => {
    it("applies only the filters of the report it is given", () => {
      const applied = cascadeEntityFilters("purchase-material", {
        material_id: ID_B,
        vehicle_category_id: ID_C,
      });

      expect(applied.material_id).toEqual(ID_B);
      expect(applied.vehicle_category_id).toBeUndefined();
    });
  });

  describe("resolveAllowedNarrowingParams (options narrow top-down only)", () => {
    it("never narrows a root filter by its children", () => {
      expect(resolveAllowedNarrowingParams("purchase-haulage", "supplier")).toEqual([]);
      expect(resolveAllowedNarrowingParams("purchase-material", "origin")).toEqual([]);
      expect(resolveAllowedNarrowingParams("sale-material", "customer")).toEqual([]);
      expect(resolveAllowedNarrowingParams("sale-haulage", "customer")).toEqual([]);
      expect(resolveAllowedNarrowingParams("travel-allowance", "driver")).toEqual([]);
    });

    it("narrows each step of a route chain by the root and the steps above it", () => {
      expect(resolveAllowedNarrowingParams("purchase-haulage", "origin")).toEqual(["supplier_id"]);
      expect(resolveAllowedNarrowingParams("purchase-haulage", "destination")).toEqual([
        "supplier_id",
        "origin_id",
      ]);
      expect(resolveAllowedNarrowingParams("sale-haulage", "vehicle_category")).toEqual([
        "customer_id",
        "origin_id",
        "destination_id",
      ]);
    });

    it("keeps sibling branches independent under the root filter", () => {
      expect(resolveAllowedNarrowingParams("travel-allowance", "vehicle_category")).toEqual([
        "driver_id",
      ]);
      expect(resolveAllowedNarrowingParams("travel-allowance", "origin")).toEqual(["driver_id"]);
      expect(resolveAllowedNarrowingParams("travel-allowance", "destination")).toEqual([
        "driver_id",
        "origin_id",
      ]);
      expect(resolveAllowedNarrowingParams("sale-material", "material")).toEqual(["customer_id"]);
      expect(resolveAllowedNarrowingParams("sale-material", "vehicle_category")).toEqual([
        "customer_id",
      ]);
      expect(resolveAllowedNarrowingParams("purchase-material", "material")).toEqual(["origin_id"]);
    });
  });
});
