import { z } from "@/lib/zod";

export const customersBulkDeleteRequestSchema = z.object({
  ids: z.array(z.string().uuid()).min(1),
});
export type customersBulkDeleteRequest = z.infer<typeof customersBulkDeleteRequestSchema>;

export const customersBulkDeleteResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    count: z.number().int(),
    ids: z.array(z.string().uuid()),
  }),
});
export type customersBulkDeleteResponse = z.infer<typeof customersBulkDeleteResponseSchema>;
