import { z } from "@/lib/zod";
import { vehicleSchema } from "../master-data.schema";

export const VEHICLES_SEARCH_COLUMNS = [
  "plate_number",
  "length",
  "width",
  "height",
  "volume",
  "category",
  "vehicle_type",
  "supplier",
] as const;
export type VehicleSearchColumn = (typeof VEHICLES_SEARCH_COLUMNS)[number];

export const vehiclesListQuerySchema = z.object({
  q: z.string().optional().default(""),
  searchColumns: z.array(z.enum(VEHICLES_SEARCH_COLUMNS)).optional(),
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
  exclude_ongoing: z
    .string()
    .optional()
    .transform((val) => val === "true"),
  vehicle_type: z.enum(["internal", "external"]).optional(),
  sortBy: z.enum(["plate_number", "volume"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});

export type VehiclesListQuery = z.infer<typeof vehiclesListQuerySchema>;

export const vehiclesListResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(vehicleSchema),
  meta: z.object({ page: z.number().int(), limit: z.number().int(), total: z.number().int() }),
});
export type vehiclesListResponse = z.infer<typeof vehiclesListResponseSchema>;

export const MOCK_RESPONSE: vehiclesListResponse = {
  success: true,
  data: [
    {
      id: "e3a4e10f-2c8b-4a01-9a0d-1d2f00003001",
      plate_number: "B 9898 AKK",
      vehicle_type: "internal",
      vehicle_category: "DTT BU",
      capacity: "12 ton",
      is_active: true,
      created_at: "2026-01-05T08:00:00+07:00",
      updated_at: "2026-01-05T08:00:00+07:00",
    },
  ],
  meta: {
    page: 1,
    limit: 20,
    total: 1,
  },
};
