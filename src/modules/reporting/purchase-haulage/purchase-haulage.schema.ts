import { z } from "zod";
import {
  PURCHASE_HAULAGE_SORT_COLUMNS,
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

export const purchaseHaulageQuerySchema = z.object({
  date_from: z.string().min(1, "Tanggal awal wajib diisi"),
  date_to: z.string().min(1, "Tanggal akhir wajib diisi"),
  supplier_id: uuidArrayTransform,
  origin_id: uuidArrayTransform,
  destination_id: uuidArrayTransform,
  vehicle_category_id: uuidArrayTransform,
  sort: z.enum(PURCHASE_HAULAGE_SORT_COLUMNS).optional().default("tanggal"),
  order: z.enum(SORT_ORDER_ENUM).optional().default("asc"),
  page: z.coerce.number().int().min(1).optional().default(1),
});

export type PurchaseHaulageQueryInput = z.infer<typeof purchaseHaulageQuerySchema>;

export const ALL_PURCHASE_HAULAGE_COLUMNS = [
  "no",
  "tanggal",
  "nama_pemasok",
  "asal",
  "tujuan",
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

export type PurchaseHaulageColumn = (typeof ALL_PURCHASE_HAULAGE_COLUMNS)[number];

export const purchaseHaulageRowSchema = z.object({
  no: z.number().int().min(1),
  tanggal: z.string(),
  nama_pemasok: z.string(),
  asal: z.string(),
  tujuan: z.string(),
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

export type PurchaseHaulageRow = z.infer<typeof purchaseHaulageRowSchema>;

export const purchaseHaulageTotalsSchema = z.object({
  qty_ton: z.string(),
  qty_m3: z.string(),
  dpp: z.null(),
  ppn: z.null(),
  total: z.null(),
});

export type PurchaseHaulageTotals = z.infer<typeof purchaseHaulageTotalsSchema>;

export const purchaseHaulageResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(purchaseHaulageRowSchema),
  meta: paginationMetaSchema,
  totals: purchaseHaulageTotalsSchema,
  visible_columns: z.array(z.string()),
});

export type PurchaseHaulageResponse = z.infer<typeof purchaseHaulageResponseSchema>;
