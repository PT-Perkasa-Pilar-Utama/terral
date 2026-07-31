import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";

export const voucherRedeemPathParamsSchema = z.object({
  id: z.string().uuid("ID must be UUID"),
});
export type VoucherRedeemPathParams = z.infer<typeof voucherRedeemPathParamsSchema>;

export const voucherRedeemQueryParamsSchema = z.object({
  t: z.string().min(1, "Token tidak boleh kosong"),
});
export type VoucherRedeemQueryParams = z.infer<typeof voucherRedeemQueryParamsSchema>;

export const voucherRedeemResponseSchema = successEnvelope(
  z.object({
    voucher_id: z.string().uuid(),
    status: z.literal("redeemed"),
    redeemed_at: z.string(),
  }),
);
export type VoucherRedeemResponse = z.infer<typeof voucherRedeemResponseSchema>;
