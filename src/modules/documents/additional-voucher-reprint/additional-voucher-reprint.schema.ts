import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";

export const additionalVoucherReprintResponseSchema = successEnvelope(
  z.object({
    voucher_id: z.string().uuid(),
    status: z.literal("active"),
    reprint_count: z.number().int(),
    print_url: z.string(),
  }),
);
export type AdditionalVoucherReprintResponse = z.infer<
  typeof additionalVoucherReprintResponseSchema
>;

export const MOCK_RESPONSE: AdditionalVoucherReprintResponse = {
  success: true,
  data: {
    voucher_id: "44445555-6666-7777-8888-999900000088",
    status: "active",
    reprint_count: 1,
    print_url: "/print/additional-vouchers/44445555-6666-7777-8888-999900000088",
  },
};
