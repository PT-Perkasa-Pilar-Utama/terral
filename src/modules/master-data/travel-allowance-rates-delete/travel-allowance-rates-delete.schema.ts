import { z } from "@/lib/zod";

export const travelAllowanceRatesDeleteResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({ id: z.string().uuid(), is_active: z.literal(false) }),
});
export type TravelAllowanceRatesDeleteResponse = z.infer<
  typeof travelAllowanceRatesDeleteResponseSchema
>;

export const MOCK_RESPONSE: TravelAllowanceRatesDeleteResponse = {
  success: true,
  data: {
    id: "aabbe10f-2c8b-4a01-9a0d-1d2f00005001",
    is_active: false,
  },
};
