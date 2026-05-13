import { z } from "@/lib/zod";

export const voucherPrintResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({ html: z.string() }),
});
export type VoucherPrintResponse = z.infer<typeof voucherPrintResponseSchema>;

export const MOCK_RESPONSE: VoucherPrintResponse = {
  success: true,
  data: {
    html: "<html><body><h1>VOUCHER UANG JALAN</h1><p>Mock QR inline.</p></body></html>",
  },
};
