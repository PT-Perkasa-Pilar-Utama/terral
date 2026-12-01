import { z } from "@/lib/zod";

export const vehiclesBulkDeleteRequestSchema = z.object({
  ids: z.array(z.string().uuid()).min(1),
});
export type vehiclesBulkDeleteRequest = z.infer<typeof vehiclesBulkDeleteRequestSchema>;

export const vehiclesBulkDeleteResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    count: z.number().int(),
    ids: z.array(z.string().uuid()),
  }),
});
export type vehiclesBulkDeleteResponse = z.infer<typeof vehiclesBulkDeleteResponseSchema>;
