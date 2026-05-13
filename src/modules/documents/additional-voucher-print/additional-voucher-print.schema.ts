import { z } from "@/lib/zod";

export const additionalVoucherPrintResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({ html: z.string() }),
});
export type AdditionalVoucherPrintResponse = z.infer<typeof additionalVoucherPrintResponseSchema>;

export const MOCK_RESPONSE: AdditionalVoucherPrintResponse = {
  success: true,
  data: {
    html: "<html><body><h1>VOUCHER UJ TAMBAHAN</h1></body></html>",
  },
};
