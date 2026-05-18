import { z } from "@/lib/zod";
import { materialSchema } from "../master-data.schema";

export const materialsListQuerySchema = z.object({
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
