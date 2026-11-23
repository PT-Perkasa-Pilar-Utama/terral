import { z } from "@/lib/zod";
import { supplierSchema } from "../master-data.schema";

export const suppliersListQuerySchema = z.object({
  q: z.string().default(""),
  is_active: z
    .string()
    .default("true")
    .transform((val) => val !== "false"),
  page: z
    .string()
    .default("1")
    .transform((val) => Math.max(1, parseInt(val, 10) || 1)),
  limit: z
    .string()
    .default("20")
    .transform((val) => Math.max(1, parseInt(val, 10) || 20)),
  sortBy: z.enum(["code", "name", "inisial"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});
export type SuppliersListQuery = z.infer<typeof suppliersListQuerySchema>;

export const suppliersListResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(supplierSchema),
  meta: z.object({
    page: z.number(),
    limit: z.number(),
    total: z.number(),
  }),
});
export type SuppliersListResponse = z.infer<typeof suppliersListResponseSchema>;

export const MOCK_RESPONSE: SuppliersListResponse = {
  success: true,
  data: [
    {
      id: "e3a4e10f-2c8b-4a01-9a0d-1d2f00003001",
      code: "SUPP0001",
      name: "PT Tarabatuh Manunggal",
      inisial: "TTM",
      category: "Perusahaan",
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
