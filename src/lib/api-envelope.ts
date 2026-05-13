import { z } from "@/lib/zod";

// Builds a `z.object({ success: true, data })` wrapper for endpoint response
// schemas. Pair-only — error envelopes are uniform and live in lib/http.ts.
export function successEnvelope<T extends z.ZodTypeAny>(
  data: T,
): z.ZodObject<{ success: z.ZodLiteral<true>; data: T }> {
  return z.object({ success: z.literal(true), data });
}
