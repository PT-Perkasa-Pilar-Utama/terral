import { z } from "@/lib/zod";

// Aggregate health schema matching the 08-system spec
export const aggregateHealthResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    status: z.enum(["ok", "degraded"]),
    app_env: z.enum(["dev", "test", "prod"]),
    version: z.string(),
    time: z.string().datetime(),
    dependencies: z.object({
      db: z.enum(["connected", "unreachable"]),
      redis: z.enum(["connected", "unreachable"]),
      s3: z.enum(["reachable", "unreachable"]),
    }),
    services: z.object({
      auth: z.enum(["ok", "degraded"]),
      work_orders: z.enum(["ok", "degraded"]),
      audit: z.enum(["ok", "degraded"]),
      storage: z.enum(["ok", "degraded"]),
      documents: z.enum(["ok", "degraded"]),
      master_data: z.enum(["ok", "degraded"]),
      health: z.enum(["ok", "degraded"]),
    }),
  }),
});

export type AggregateHealthResponse = z.infer<typeof aggregateHealthResponseSchema>;
