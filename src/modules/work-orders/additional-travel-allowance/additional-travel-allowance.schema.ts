import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";

export const additionalAllowanceRequestSchema = z.object({
  amount: z.number().int().nonnegative(),
});
export type AdditionalAllowanceRequest = z.infer<typeof additionalAllowanceRequestSchema>;

export const additionalAllowanceResponseSchema = successEnvelope(
  z.object({
    voucher: z.object({
      id: z.string().uuid(),
      type: z.literal("additional"),
      status: z.literal("active"),
      amount: z.string(),
    }),
    total_travel_allowance: z.string(),
  }),
);
export type AdditionalAllowanceResponse = z.infer<typeof additionalAllowanceResponseSchema>;

export const MOCK_REQUEST: AdditionalAllowanceRequest = {
  amount: 100000,
};

export const MOCK_RESPONSE: AdditionalAllowanceResponse = {
  success: true,
  data: {
    voucher: {
      id: "44445555-6666-7777-8888-999900000002",
      type: "additional",
      status: "active",
      amount: "100000.00",
    },
    total_travel_allowance: "600000.00",
  },
};
