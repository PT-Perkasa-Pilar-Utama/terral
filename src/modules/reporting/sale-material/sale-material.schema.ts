import { z } from "zod";
import {
  SALE_MATERIAL_SORT_COLUMNS,
  SORT_ORDER_ENUM,
  paginationMetaSchema,
} from "../reporting.schema";

const uuidArrayTransform = z
  .union([z.string(), z.array(z.string())])
  .transform((val): string[] => {
    if (Array.isArray(val)) {
      return val.flatMap((v) =>
        v
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      );
    }
    return val
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  })
  .pipe(z.array(z.string().uuid()))
  .optional();

export const saleMaterialQuerySchema = z.object({
  date_from: z.string().min(1, "Tanggal awal wajib diisi"),
  date_to: z.string().min(1, "Tanggal akhir wajib diisi"),
  customer_id: uuidArrayTransform,
  vehicle_category_id: uuidArrayTransform,
  material_id: uuidArrayTransform,
  sort: z.enum(SALE_MATERIAL_SORT_COLUMNS).optional().default("tanggal"),
  order: z.enum(SORT_ORDER_ENUM).optional().default("asc"),
  page: z.coerce.number().int().min(1).optional().default(1),
});

export type SaleMaterialQueryInput = z.infer<typeof saleMaterialQuerySchema>;

export const ALL_SALE_MATERIAL_COLUMNS = [
  "no",
  "tanggal",
  "nama_pelanggan",
  "no_sj_bds",
  "nopol",
  "nama_material",
  "qty_ton",
  "qty_m3",
  "harsat",
  "dpp",
  "ppn",
  "total",
] as const;

export type SaleMaterialColumn = (typeof ALL_SALE_MATERIAL_COLUMNS)[number];

export const saleMaterialRowSchema = z.object({
  no: z.number().int().min(1),
  tanggal: z.string(),
  nama_pelanggan: z.string(),
  no_sj_bds: z.string(),
  nopol: z.string(),
  nama_material: z.string(),
  qty_ton: z.string(),
  qty_m3: z.string(),
  harsat: z.null(),
  dpp: z.null(),
  ppn: z.null(),
  total: z.null(),
});

export type SaleMaterialRow = z.infer<typeof saleMaterialRowSchema>;

export const saleMaterialTotalsSchema = z.object({
  qty_ton: z.string(),
  qty_m3: z.string(),
  dpp: z.null(),
  ppn: z.null(),
  total: z.null(),
});

export type SaleMaterialTotals = z.infer<typeof saleMaterialTotalsSchema>;

export const saleMaterialResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(saleMaterialRowSchema),
  meta: paginationMetaSchema,
  totals: saleMaterialTotalsSchema,
  visible_columns: z.array(z.string()),
});

export type SaleMaterialResponse = z.infer<typeof saleMaterialResponseSchema>;
