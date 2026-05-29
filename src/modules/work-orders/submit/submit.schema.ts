import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";

export const submitWorkOrderParamsSchema = z.object({
  id: z.string().uuid("ID Work Order tidak valid"),
});
export type SubmitWorkOrderParams = z.infer<typeof submitWorkOrderParamsSchema>;

export const submitWorkOrderResponseSchema = successEnvelope(
  z.object({
    id: z.string().uuid(),
    status: z.literal("ready_to_process"),
    submitted_at: z.string(),
  }),
);
export type SubmitWorkOrderResponse = z.infer<typeof submitWorkOrderResponseSchema>;

export const MOCK_RESPONSE: SubmitWorkOrderResponse = {
  success: true,
  data: {
    id: "11112222-3333-4444-5555-666677770017",
    status: "ready_to_process",
    submitted_at: "2026-01-11T08:00:00+07:00",
  },
};
