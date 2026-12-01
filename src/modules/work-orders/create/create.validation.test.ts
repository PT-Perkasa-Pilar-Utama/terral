import { describe, it, expect } from "bun:test";
import { createWorkOrderRequestSchema, createWorkOrderApiSchema } from "./create.schema";
import type { CreateWorkOrderRequest } from "./create.schema";
import { todayJakarta } from "@/lib/utils";

const VALID_INPUT: CreateWorkOrderRequest = {
  order_date: todayJakarta(),
  order_type: "trucking_material",
  customer_id: "cd1a4e10-2c8b-4a01-9a0d-1d2f00000001",
  material_id: "ab1c4e10-2c8b-4a01-9a0d-1d2f00001001",
  origin_location_id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001",
  destination_location_id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002002",
  vehicle_type: "internal",
  vehicle_id: "e3a4e10f-2c8b-4a01-9a0d-1d2f00003001",
  driver_id: "f4a4e10f-2c8b-4a01-9a0d-1d2f00004001",
  delivery_note_number: "2600018",
  delivery_order_number: "260006",
  has_travel_allowance: true,
};

describe("POST /work-orders validations Zod conditional schemas", () => {
  it("fails validation if order_type = 'trucking_material' but material_id is missing", () => {
    const parsed = createWorkOrderRequestSchema.safeParse({
      ...VALID_INPUT,
      material_id: undefined,
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const issue = parsed.error.issues.find((i) => i.path.includes("material_id"));
      expect(issue).toBeDefined();
      expect(issue?.message).toMatch(/Material wajib diisi|Wajib dipilih dari daftar/);
    }
  });

  it("fails validation if order_type = 'trucking_material' but delivery_order_number is missing", () => {
    const parsed = createWorkOrderRequestSchema.safeParse({
      ...VALID_INPUT,
      delivery_order_number: undefined,
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const issue = parsed.error.issues.find((i) => i.path.includes("delivery_order_number"));
      expect(issue).toBeDefined();
      expect(issue?.message).toMatch(/No. DO wajib diisi|Wajib dipilih dari daftar/);
    }
  });

  it("passes validation if order_type = 'trucking_only' and material_id & delivery_order_number are absent", () => {
    const parsed = createWorkOrderRequestSchema.safeParse({
      ...VALID_INPUT,
      order_type: "trucking_only",
      material_id: undefined,
      delivery_order_number: undefined,
    });
    expect(parsed.success).toBe(true);
  });

  describe("createWorkOrderApiSchema date lock", () => {
    it("accepts order_date matching todayJakarta()", () => {
      const parsed = createWorkOrderApiSchema.safeParse(VALID_INPUT);
      expect(parsed.success).toBe(true);
    });

    it("rejects order_date in the past", () => {
      const parsed = createWorkOrderApiSchema.safeParse({
        ...VALID_INPUT,
        order_date: "2020-01-01",
      });
      expect(parsed.success).toBe(false);
      if (!parsed.success) {
        const issue = parsed.error.issues.find((i) => i.path.includes("order_date"));
        expect(issue).toBeDefined();
        expect(issue?.message).toBe("Tanggal SPK harus hari ini");
      }
    });

    it("rejects order_date in the future", () => {
      const parsed = createWorkOrderApiSchema.safeParse({
        ...VALID_INPUT,
        order_date: "2099-01-01",
      });
      expect(parsed.success).toBe(false);
      if (!parsed.success) {
        const issue = parsed.error.issues.find((i) => i.path.includes("order_date"));
        expect(issue).toBeDefined();
        expect(issue?.message).toBe("Tanggal SPK harus hari ini");
      }
    });
  });
});
