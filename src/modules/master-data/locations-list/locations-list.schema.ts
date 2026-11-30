import { z } from "@/lib/zod";
import { locationSchema } from "../master-data.schema";

/** Keys accepted in `searchColumns`. Without it the list searches the location name only. */
export const LOCATIONS_SEARCH_COLUMNS = ["code", "name"] as const;
export type LocationSearchColumn = (typeof LOCATIONS_SEARCH_COLUMNS)[number];
/** Scope of the Data Lokasi page (UAT 27/11): the location name only. */
export const LOCATIONS_DEFAULT_SEARCH_COLUMNS: readonly LocationSearchColumn[] = ["name"];

export const locationsListQuerySchema = z.object({
  q: z.string().optional().default(""),
  searchColumns: z.array(z.enum(LOCATIONS_SEARCH_COLUMNS)).optional(),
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
  type: z.string().optional().default(""),
  sortBy: z.enum(["code", "name"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});

export type LocationsListQuery = z.infer<typeof locationsListQuerySchema>;

export const locationsListResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(locationSchema),
  meta: z.object({ page: z.number().int(), limit: z.number().int(), total: z.number().int() }),
});
export type locationsListResponse = z.infer<typeof locationsListResponseSchema>;

export const MOCK_RESPONSE: locationsListResponse = {
  success: true,
  data: [
    {
      id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001",
      code: "CIAN",
      name: "Cianjur",
      type: "bidirectional",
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
