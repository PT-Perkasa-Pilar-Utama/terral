import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";

export const processWorkOrderRequestSchema = z.object({
  volume: z.object({
    completion_date: z.string().date(),
    volume_unit: z.enum(["ton", "m3"]),
    density_tons: z.number().positive(),
    density_m3: z.number().positive(),
    loading_volume_tons: z.number().positive(),
    unloading_volume_tons: z.number().positive(),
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
