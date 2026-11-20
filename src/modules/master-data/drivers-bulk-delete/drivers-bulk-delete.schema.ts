import { z } from "@/lib/zod";

export const driversBulkDeleteRequestSchema = z.object({
  ids: z.array(z.string().uuid()).min(1),
});
export type driversBulkDeleteRequest = z.infer<typeof driversBulkDeleteRequestSchema>;

export const driversBulkDeleteResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    count: z.number().int(),
    ids: z.array(z.string().uuid()),
  }),
});
export type driversBulkDeleteResponse = z.infer<typeof driversBulkDeleteResponseSchema>;
