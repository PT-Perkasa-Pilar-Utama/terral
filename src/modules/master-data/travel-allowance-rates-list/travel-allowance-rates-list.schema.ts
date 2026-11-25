import { z } from "@/lib/zod";
import { travelAllowanceRateSchema } from "../master-data.schema";

export const TRAVEL_ALLOWANCE_SEARCH_COLUMNS = [
  "origin_location",
  "destination_location",
  "category",
] as const;
export type TravelAllowanceSearchColumn = (typeof TRAVEL_ALLOWANCE_SEARCH_COLUMNS)[number];

export const travelAllowanceRatesListQuerySchema = z.object({
  q: z.string().optional().default(""),
  searchColumns: z
    .array(z.enum(["origin_location", "destination_location", "category"]))
    .optional(),
  is_active: z
    .string()
    .optional()
    .transform((val) => {
      if (val === undefined) return true;
      return val !== "false";
    }),
  page: z
    .string()
    .optional()
    .transform((val) => {
      if (val === undefined) return 1;
      const parsed = parseInt(val, 10);
      return isNaN(parsed) || parsed < 1 ? 1 : parsed;
    }),
  limit: z
    .string()
    .optional()
    .transform((val) => {
      if (val === undefined) return 20;
      const parsed = parseInt(val, 10);
      return isNaN(parsed) || parsed < 1 ? 20 : parsed;
    }),
});

export type TravelAllowanceRatesListQuery = z.infer<typeof travelAllowanceRatesListQuerySchema>;

export const travelAllowanceRatesListResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(travelAllowanceRateSchema),
  meta: z.object({ page: z.number().int(), limit: z.number().int(), total: z.number().int() }),
});
export type TravelAllowanceRatesListResponse = z.infer<
  typeof travelAllowanceRatesListResponseSchema
>;

export const MOCK_RESPONSE: TravelAllowanceRatesListResponse = {
  success: true,
  data: [
    {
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
      amount: "500000.00",
      currency: "IDR",
      is_active: true,
    },
  ],
  meta: {
    page: 1,
    limit: 20,
    total: 1,
  },
};
