import { z } from "@/lib/zod";

export const materialsBulkDeleteRequestSchema = z.object({
  ids: z.array(z.string().uuid()).min(1),
});
export type materialsBulkDeleteRequest = z.infer<typeof materialsBulkDeleteRequestSchema>;

export const materialsBulkDeleteResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    count: z.number().int(),
    ids: z.array(z.string().uuid()),
  }),
});
export type materialsBulkDeleteResponse = z.infer<typeof materialsBulkDeleteResponseSchema>;
