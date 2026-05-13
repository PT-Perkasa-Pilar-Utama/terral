import { z } from "@/lib/zod";

export const travelAllowanceRatesLookupResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({ amount: z.number().int(), currency: z.string() }),
});
export type TravelAllowanceRatesLookupResponse = z.infer<
  typeof travelAllowanceRatesLookupResponseSchema
>;

export const MOCK_RESPONSE: TravelAllowanceRatesLookupResponse = {
  success: true,
  data: {
    amount: 500000,
    currency: "IDR",
  },
};
