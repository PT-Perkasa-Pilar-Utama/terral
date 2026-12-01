import { z } from "@/lib/zod";

export const locationsBulkDeleteRequestSchema = z.object({
  ids: z.array(z.string().uuid()).min(1),
});
export type locationsBulkDeleteRequest = z.infer<typeof locationsBulkDeleteRequestSchema>;

export const locationsBulkDeleteResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    count: z.number().int(),
    ids: z.array(z.string().uuid()),
  }),
});
export type locationsBulkDeleteResponse = z.infer<typeof locationsBulkDeleteResponseSchema>;
