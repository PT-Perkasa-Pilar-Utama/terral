import { z } from "@/lib/zod";
import { vehicleSchema } from "../master-data.schema";

export const vehiclesListQuerySchema = z.object({
  q: z.string().optional().default(""),
  is_active: z
    .string()
    .optional()
    .transform((val) => val !== "false")
    .default("true"),
  page: z
    .string()
    .optional()
    .transform((val) => parseInt(val ?? "1", 10))
    .pipe(z.number().int().positive().default(1)),
  limit: z
    .string()
    .optional()
    .transform((val) => parseInt(val ?? "20", 10))
    .pipe(z.number().int().positive().default(20)),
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
