import { z } from "@/lib/zod";
import { travelAllowanceRateSchema, travelAllowanceRatePatchSchema } from "../master-data.schema";

export const travelAllowanceRatesUpdateRequestSchema = travelAllowanceRatePatchSchema;
export type TravelAllowanceRatesUpdateRequest = z.infer<
  typeof travelAllowanceRatesUpdateRequestSchema
>;

export const travelAllowanceRatesUpdateResponseSchema = z.object({
  success: z.literal(true),
  data: travelAllowanceRateSchema,
});
export type TravelAllowanceRatesUpdateResponse = z.infer<
  typeof travelAllowanceRatesUpdateResponseSchema
>;

export const MOCK_REQUEST: TravelAllowanceRatesUpdateRequest = {
  amount: 525000,
};

export const MOCK_RESPONSE: TravelAllowanceRatesUpdateResponse = {
  success: true,
  data: {
    id: "aabbe10f-2c8b-4a01-9a0d-1d2f00005001",
    origin_location: {
      id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001",
      code: "CIAN",
      name: "Cianjur",
    },
    destination_location: {
      id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002002",
      code: "CIAW",
      name: "Ciawi",
    },
    vehicle_category: "DTT BU",
    amount: "525000.00",
    currency: "IDR",
    is_active: true,
  },
};
