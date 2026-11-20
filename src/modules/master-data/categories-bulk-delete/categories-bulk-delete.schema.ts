import { z } from "@/lib/zod";

export const categoriesBulkDeleteRequestSchema = z.object({
  ids: z.array(z.string().uuid()).min(1),
});
export type categoriesBulkDeleteRequest = z.infer<typeof categoriesBulkDeleteRequestSchema>;

export const categoriesBulkDeleteResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    count: z.number().int(),
    ids: z.array(z.string().uuid()),
  }),
});
export type categoriesBulkDeleteResponse = z.infer<typeof categoriesBulkDeleteResponseSchema>;
