import { z } from "@/lib/zod";
import { driverSchema } from "../master-data.schema";

/** Keys accepted in `searchColumns`. Without it the list searches the driver name only. */
export const DRIVERS_SEARCH_COLUMNS = ["code", "name"] as const;
export type DriverSearchColumn = (typeof DRIVERS_SEARCH_COLUMNS)[number];
/** Scope of the Data Sopir page (UAT 27/11): the driver name only. */
export const DRIVERS_DEFAULT_SEARCH_COLUMNS: readonly DriverSearchColumn[] = ["name"];

export const driversListQuerySchema = z.object({
  q: z.string().optional().default(""),
  searchColumns: z.array(z.enum(DRIVERS_SEARCH_COLUMNS)).optional(),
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
  sortBy: z.enum(["code", "name"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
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
      code: "9001",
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
