import { z } from "@/lib/zod";

// ── DB probe ────────────────────────────────────────────────────────────

export const dbProbeResponseSchema = z.union([
  z.object({
    success: z.literal(true),
    data: z.object({
      status: z.literal("connected"),
      latency_ms: z.number().int().nonnegative(),
    }),
  }),
  z.object({
    success: z.literal(false),
    error: z.object({ code: z.literal("DB_UNREACHABLE"), message: z.string() }),
  }),
]);
export type DbProbeResponse = z.infer<typeof dbProbeResponseSchema>;

// ── Redis probe ──────────────────────────────────────────────────────────

export const redisProbeResponseSchema = z.union([
  z.object({
    success: z.literal(true),
    data: z.object({
      status: z.literal("connected"),
      latency_ms: z.number().int().nonnegative(),
    }),
  }),
  z.object({
    success: z.literal(false),
    error: z.object({ code: z.literal("REDIS_UNREACHABLE"), message: z.string() }),
  }),
]);
export type RedisProbeResponse = z.infer<typeof redisProbeResponseSchema>;

// ── S3 probe ─────────────────────────────────────────────────────────────

export const s3ProbeResponseSchema = z.union([
  z.object({
    success: z.literal(true),
    data: z.object({
      status: z.literal("reachable"),
      bucket: z.string(),
      prefix: z.string(),
    }),
  }),
  z.object({
    success: z.literal(false),
    error: z.object({ code: z.literal("S3_UNREACHABLE"), message: z.string() }),
  }),
]);
export type S3ProbeResponse = z.infer<typeof s3ProbeResponseSchema>;

// ── Services probe ───────────────────────────────────────────────────────

export const moduleProbeResultSchema = z.union([
  z.object({ status: z.literal("ok") }),
  z.object({ status: z.literal("degraded"), reason: z.string() }),
]);
export type ModuleProbeResult = z.infer<typeof moduleProbeResultSchema>;

const serviceStatusSchema = z.object({
  status: z.enum(["ok", "degraded"]),
  reason: z.string().optional(),
});

export const servicesProbeResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    auth: serviceStatusSchema,
    work_orders: serviceStatusSchema,
    audit: serviceStatusSchema,
    storage: serviceStatusSchema,
    documents: serviceStatusSchema,
    master_data: serviceStatusSchema,
    health: serviceStatusSchema,
  }),
});
export type ServicesProbeResponse = z.infer<typeof servicesProbeResponseSchema>;
