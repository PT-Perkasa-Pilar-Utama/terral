import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";

export const additionalAllowanceRequestSchema = z.object({
  amount: z.number().int().positive("Nominal harus lebih besar dari 0"),
});
export type AdditionalAllowanceRequest = z.infer<typeof additionalAllowanceRequestSchema>;

export const additionalAllowanceResponseSchema = successEnvelope(
  z.object({
    id: z.string().uuid(),
    additional_voucher_id: z.string().uuid(),
    additional_travel_allowance_amount: z.number().int().positive(),
    total_travel_allowance_amount: z.number().int().positive(),
  }),
);
export type AdditionalAllowanceResponse = z.infer<typeof additionalAllowanceResponseSchema>;

export const MOCK_REQUEST: AdditionalAllowanceRequest = {
  amount: 100000,
};

export const MOCK_RESPONSE: AdditionalAllowanceResponse = {
  success: true,
  data: {
    id: "11112222-3333-4444-5555-666677770017",
    additional_voucher_id: "44445555-6666-7777-8888-999900000002",
    additional_travel_allowance_amount: 100000,
    total_travel_allowance_amount: 600000,
  },
};
