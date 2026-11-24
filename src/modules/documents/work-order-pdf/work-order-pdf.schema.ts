import { z } from "@/lib/zod";

export const workOrderPdfParamsSchema = z.object({
  id: z.string().uuid("ID Surat Perintah Kerja tidak valid"),
});
export type WorkOrderPdfParams = z.infer<typeof workOrderPdfParamsSchema>;

export const workOrderPdfResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    filename: z.string(),
    content_type: z.literal("application/pdf"),
  }),
});
export type WorkOrderPdfResponse = z.infer<typeof workOrderPdfResponseSchema>;
