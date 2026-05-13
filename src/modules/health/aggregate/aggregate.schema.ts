import { z } from "@/lib/zod";

const componentSchema = z.object({
  status: z.enum(["ok", "degraded", "down"]),
  latency_ms: z.number().int().nonnegative().optional(),
  message: z.string().optional(),
});

export const aggregateHealthResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    status: z.enum(["ok", "degraded", "down"]),
    components: z.object({
      db: componentSchema,
      redis: componentSchema,
      s3: componentSchema,
      services: componentSchema,
    }),
  }),
});
export type AggregateHealthResponse = z.infer<typeof aggregateHealthResponseSchema>;

// Health has no MOCK constants — it's the one module that returns real probe
// data. The Sprint-0 scaffold result is a hardcoded ok, but the test asserts
// the live aggregate function so future real probes don't break the contract.
