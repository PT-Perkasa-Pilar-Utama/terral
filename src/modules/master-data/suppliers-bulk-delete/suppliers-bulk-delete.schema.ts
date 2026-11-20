import { z } from "@/lib/zod";

export const suppliersBulkDeleteRequestSchema = z.object({
  ids: z.array(z.string().uuid()).min(1),
});
export type suppliersBulkDeleteRequest = z.infer<typeof suppliersBulkDeleteRequestSchema>;

export const suppliersBulkDeleteResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    count: z.number().int(),
    ids: z.array(z.string().uuid()),
  }),
});
export type suppliersBulkDeleteResponse = z.infer<typeof suppliersBulkDeleteResponseSchema>;
