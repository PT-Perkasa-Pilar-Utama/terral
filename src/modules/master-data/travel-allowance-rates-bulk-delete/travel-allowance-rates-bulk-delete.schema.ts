import { z } from "@/lib/zod";

export const travelAllowanceRatesBulkDeleteRequestSchema = z.object({
  ids: z.array(z.string().uuid()).min(1),
});
export type travelAllowanceRatesBulkDeleteRequest = z.infer<
  typeof travelAllowanceRatesBulkDeleteRequestSchema
>;

export const travelAllowanceRatesBulkDeleteResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    count: z.number().int(),
    ids: z.array(z.string().uuid()),
  }),
});
export type travelAllowanceRatesBulkDeleteResponse = z.infer<
  typeof travelAllowanceRatesBulkDeleteResponseSchema
>;
