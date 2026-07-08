import { z } from "@/lib/zod";
import { travelAllowanceRateSchema, travelAllowanceRateCreateSchema } from "../master-data.schema";

export const travelAllowanceRatesCreateRequestSchema = travelAllowanceRateCreateSchema;
export type TravelAllowanceRatesCreateRequest = z.infer<
  typeof travelAllowanceRatesCreateRequestSchema
>;

export const travelAllowanceRatesCreateResponseSchema = z.object({
  success: z.literal(true),
  data: travelAllowanceRateSchema,
});
export type TravelAllowanceRatesCreateResponse = z.infer<
  typeof travelAllowanceRatesCreateResponseSchema
>;

export const MOCK_REQUEST: TravelAllowanceRatesCreateRequest = {
  origin_location_id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001",
  destination_location_id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002002",
  vehicle_category: "DTT BU",
  amount: 500000,
  currency: "IDR",
};

export const MOCK_RESPONSE: TravelAllowanceRatesCreateResponse = {
  success: true,
  data: {
    id: "aabbe10f-2c8b-4a01-9a0d-1d2f00005099",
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
    amount: "500000.00",
    currency: "IDR",
    is_active: true,
  },
};
