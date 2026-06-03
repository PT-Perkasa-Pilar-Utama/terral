import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";
import { workOrderPatchSchema } from "../work-orders.schema";

export const updateWorkOrderRequestSchema = workOrderPatchSchema;
export type UpdateWorkOrderRequest = z.infer<typeof updateWorkOrderRequestSchema>;

export const updateWorkOrderResponseSchema = successEnvelope(
  z.object({ id: z.string().uuid(), updated_at: z.string() }),
);
export type UpdateWorkOrderResponse = z.infer<typeof updateWorkOrderResponseSchema>;

export const updateWorkOrderParamsSchema = z.object({
  id: z.string().uuid("ID must be UUID"),
});
export type UpdateWorkOrderParams = z.infer<typeof updateWorkOrderParamsSchema>;

export const MOCK_REQUEST: UpdateWorkOrderRequest = {
  destination_location_id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002099",
};

export const MOCK_RESPONSE: UpdateWorkOrderResponse = {
  success: true,
  data: {
    id: "11112222-3333-4444-5555-666677770017",
    updated_at: "2026-01-10T09:30:00+07:00",
  },
};
