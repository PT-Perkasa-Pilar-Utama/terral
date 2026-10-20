import { z } from "zod";
import {
  SALE_HAULAGE_SORT_COLUMNS,
  SORT_ORDER_ENUM,
  paginationMetaSchema,
} from "../reporting.schema";

export const QUANTITY_TYPES = ["loading", "unloading", "all"] as const;
export type QuantityType = (typeof QUANTITY_TYPES)[number];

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

export const saleHaulageQuerySchema = z.object({
  date_from: z.string().min(1, "Tanggal awal wajib diisi"),
  date_to: z.string().min(1, "Tanggal akhir wajib diisi"),
  customer_id: uuidArrayTransform,
  origin_id: uuidArrayTransform,
  destination_id: uuidArrayTransform,
  vehicle_category_id: uuidArrayTransform,
  quantity_type: z.enum(QUANTITY_TYPES).optional().default("all"),
  sort: z.enum(SALE_HAULAGE_SORT_COLUMNS).optional().default("tanggal"),
  order: z.enum(SORT_ORDER_ENUM).optional().default("asc"),
  page: z.coerce.number().int().min(1).optional().default(1),
});

export type SaleHaulageQueryInput = z.infer<typeof saleHaulageQuerySchema>;

export const ALL_SALE_HAULAGE_COLUMNS = [
  "no",
  "tanggal",
  "nama_pelanggan",
  "asal",
  "tujuan",
  "no_sj_bds",
  "nopol",
  "nama_material",
  "qty_loading_ton",
  "qty_loading_m3",
  "qty_unloading_ton",
  "qty_unloading_m3",
  "selisih_ton",
  "selisih_m3",
  "harsat",
  "dpp",
  "ppn",
  "total",
] as const;

export type SaleHaulageColumn = (typeof ALL_SALE_HAULAGE_COLUMNS)[number];

export const saleHaulageRowSchema = z.object({
  no: z.number().int().min(1),
  tanggal: z.string(),
  nama_pelanggan: z.string(),
  asal: z.string(),
  tujuan: z.string(),
  no_sj_bds: z.string(),
  nopol: z.string(),
  nama_material: z.string(),
  qty_loading_ton: z.string(),
  qty_loading_m3: z.string(),
  qty_unloading_ton: z.string(),
  qty_unloading_m3: z.string(),
  selisih_ton: z.string(),
  selisih_m3: z.string(),
  harsat: z.null(),
  dpp: z.null(),
  ppn: z.null(),
  total: z.null(),
});

export type SaleHaulageRow = z.infer<typeof saleHaulageRowSchema>;

export const saleHaulageTotalsSchema = z.object({
  qty_loading_ton: z.string().nullable(),
  qty_loading_m3: z.string().nullable(),
  qty_unloading_ton: z.string().nullable(),
  qty_unloading_m3: z.string().nullable(),
  selisih_ton: z.string().nullable(),
  selisih_m3: z.string().nullable(),
  dpp: z.null(),
  ppn: z.null(),
  total: z.null(),
});

export type SaleHaulageTotals = z.infer<typeof saleHaulageTotalsSchema>;

export const saleHaulageResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(saleHaulageRowSchema),
  meta: paginationMetaSchema,
  totals: saleHaulageTotalsSchema,
  visible_columns: z.array(z.string()),
});

export type SaleHaulageResponse = z.infer<typeof saleHaulageResponseSchema>;
