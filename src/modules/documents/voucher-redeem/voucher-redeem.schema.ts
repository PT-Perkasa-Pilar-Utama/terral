import { z } from "@/lib/zod";

export const voucherRedeemResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({ html: z.string() }),
});
export type VoucherRedeemResponse = z.infer<typeof voucherRedeemResponseSchema>;

export const MOCK_RESPONSE: VoucherRedeemResponse = {
  success: true,
  data: {
    html: "<html><body>Voucher berhasil dicairkan. Mohon periksa bukti di aplikasi.</body></html>",
  },
};
