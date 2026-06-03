import { z } from "@/lib/zod";

export const travelAllowanceRatesLookupQuerySchema = z.object({
  origin_location_id: z.string().uuid("ID lokasi asal harus berupa UUID"),
  destination_location_id: z.string().uuid("ID lokasi tujuan harus berupa UUID"),
  vehicle_category_id: z.string().uuid("ID kategori kendaraan harus berupa UUID").optional(),
  vehicle_id: z.string().uuid("ID kendaraan harus berupa UUID").optional(),
  plate_number: z.string().optional(),
});

export type TravelAllowanceRatesLookupQuery = z.infer<typeof travelAllowanceRatesLookupQuerySchema>;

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
