import { z } from "@/lib/zod";

export const voucherPdfParamsSchema = z.object({
  id: z.string().uuid("ID Voucher tidak valid"),
});
export type VoucherPdfParams = z.infer<typeof voucherPdfParamsSchema>;

export const voucherPdfResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    filename: z.string(),
    content_type: z.literal("application/pdf"),
  }),
});
export type VoucherPdfResponse = z.infer<typeof voucherPdfResponseSchema>;
