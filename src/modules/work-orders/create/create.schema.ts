import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";
import { WORK_ORDER_NUMBER_PATTERN } from "@terral/shared";

export const createWorkOrderRequestSchema = z.object({
  order_date: z.string(),
  order_type: z.enum(["trucking_material", "trucking_only"]),
  customer_id: z.string().uuid(),
  material_id: z.string().uuid().optional(),
  origin_location_id: z.string().uuid(),
  destination_location_id: z.string().uuid(),
  vehicle_type: z.enum(["internal", "external"]),
  vehicle_id: z.string().uuid(),
  driver_id: z.string().uuid(),
  delivery_note_number: z.string(),
  delivery_order_number: z.string().optional(),
  has_travel_allowance: z.boolean(),
});
export type CreateWorkOrderRequest = z.infer<typeof createWorkOrderRequestSchema>;

export const createWorkOrderResponseSchema = successEnvelope(
  z.object({
    id: z.string().uuid(),
    work_order_number: z.string().regex(WORK_ORDER_NUMBER_PATTERN),
  }),
);
export type CreateWorkOrderResponse = z.infer<typeof createWorkOrderResponseSchema>;

export const MOCK_REQUEST: CreateWorkOrderRequest = {
  order_date: "2026-01-10",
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

export const MOCK_RESPONSE: CreateWorkOrderResponse = {
  success: true,
  data: {
    id: "11112222-3333-4444-5555-666677770017",
    work_order_number: "260110-0017",
  },
};
