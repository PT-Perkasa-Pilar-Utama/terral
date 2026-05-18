import { z } from "@/lib/zod";
import { driverSchema } from "../master-data.schema";

export const driversListQuerySchema = z.object({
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

export type DriversListQuery = z.infer<typeof driversListQuerySchema>;

export const driversListResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(driverSchema),
  meta: z.object({ page: z.number().int(), limit: z.number().int(), total: z.number().int() }),
});
export type driversListResponse = z.infer<typeof driversListResponseSchema>;

export const MOCK_RESPONSE: driversListResponse = {
  success: true,
  data: [
    {
      id: "f4a4e10f-2c8b-4a01-9a0d-1d2f00004001",
      name: "Yusuf",
      id_card_number: "3201011234567890",
      driver_license_number: "B-0011223344",
      phone: "0812-0000-0000",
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
