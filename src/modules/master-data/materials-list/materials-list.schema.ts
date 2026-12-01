import { z } from "@/lib/zod";
import { materialSchema } from "../master-data.schema";

export const MATERIALS_SEARCH_COLUMNS = ["code", "name", "category"] as const;
export type MaterialSearchColumn = (typeof MATERIALS_SEARCH_COLUMNS)[number];

export const materialsListQuerySchema = z.object({
  q: z.string().optional().default(""),
  searchColumns: z.array(z.enum(["code", "name", "category"])).optional(),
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
  sortBy: z.enum(["code", "name"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});

export type MaterialsListQuery = z.infer<typeof materialsListQuerySchema>;

export const materialsListResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(materialSchema),
  meta: z.object({ page: z.number().int(), limit: z.number().int(), total: z.number().int() }),
});
export type materialsListResponse = z.infer<typeof materialsListResponseSchema>;

export const MOCK_RESPONSE: materialsListResponse = {
  success: true,
  data: [
    {
      id: "ab1c4e10-2c8b-4a01-9a0d-1d2f00001001",
      code: "SCR-B",
      name: "Screening Item B",
      category: "Material Batu",
      default_unit: "ton",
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
