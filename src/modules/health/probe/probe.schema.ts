import { z } from "@/lib/zod";

export const componentHealthResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    status: z.enum(["ok", "degraded", "down"]),
    latency_ms: z.number().int().nonnegative().optional(),
    message: z.string().optional(),
  }),
});
export type ComponentHealthResponse = z.infer<typeof componentHealthResponseSchema>;

export const servicesProbeResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(
    z.object({
      module: z.string(),
      status: z.enum(["ok", "degraded", "down"]),
    }),
  ),
});
export type ServicesProbeResponse = z.infer<typeof servicesProbeResponseSchema>;
