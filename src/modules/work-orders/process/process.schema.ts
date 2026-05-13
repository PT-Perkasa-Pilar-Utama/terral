import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";

export const processWorkOrderRequestSchema = z.object({
  volume: z.object({
    completion_date: z.string(),
    volume_unit: z.enum(["ton", "m3"]),
    density: z.number(),
    loading_volume_tons: z.number(),
    unloading_volume_tons: z.number(),
  }),
});
export type ProcessWorkOrderRequest = z.infer<typeof processWorkOrderRequestSchema>;

export const processWorkOrderResponseSchema = successEnvelope(
  z.object({
    id: z.string().uuid(),
    status: z.literal("done"),
    display_number: z.string(),
    completed_at: z.string(),
  }),
);
export type ProcessWorkOrderResponse = z.infer<typeof processWorkOrderResponseSchema>;

export const MOCK_REQUEST: ProcessWorkOrderRequest = {
  volume: {
    completion_date: "2026-01-11",
    volume_unit: "ton",
    density: 1.4,
    loading_volume_tons: 35,
    unloading_volume_tons: 34,
  },
};

export const MOCK_RESPONSE: ProcessWorkOrderResponse = {
  success: true,
  data: {
    id: "11112222-3333-4444-5555-666677770017",
    status: "done",
    display_number: "TM.INT.260110-0017",
    completed_at: "2026-01-11T16:20:00+07:00",
  },
};
