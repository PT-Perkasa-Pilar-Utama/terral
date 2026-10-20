import { z } from "zod";
import {
  TRAVEL_ALLOWANCE_SORT_COLUMNS,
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

export const travelAllowanceQuerySchema = z.object({
  date_from: z.string().min(1, "Tanggal awal wajib diisi"),
  date_to: z.string().min(1, "Tanggal akhir wajib diisi"),
  driver_id: uuidArrayTransform,
  origin_id: uuidArrayTransform,
  destination_id: uuidArrayTransform,
  vehicle_category_id: uuidArrayTransform,
  sort: z.enum(TRAVEL_ALLOWANCE_SORT_COLUMNS).optional().default("tanggal"),
  order: z.enum(SORT_ORDER_ENUM).optional().default("asc"),
  page: z.coerce.number().int().min(1).optional().default(1),
});

export type TravelAllowanceQueryInput = z.infer<typeof travelAllowanceQuerySchema>;

export const ALL_TRAVEL_ALLOWANCE_COLUMNS = [
  "no",
  "tanggal",
  "nama_sopir",
  "nopol",
  "jenis_kendaraan",
  "no_sj_bds",
  "nama_material",
  "asal",
  "tujuan",
  "uang_jalan",
] as const;

export type TravelAllowanceColumn = (typeof ALL_TRAVEL_ALLOWANCE_COLUMNS)[number];

export const travelAllowanceRowSchema = z.object({
  no: z.number().int().min(1),
  tanggal: z.string(),
  nama_sopir: z.string(),
  nopol: z.string(),
  jenis_kendaraan: z.string(),
  no_sj_bds: z.string(),
  nama_material: z.string(),
  asal: z.string(),
  tujuan: z.string(),
  uang_jalan: z.string(),
});

export type TravelAllowanceRow = z.infer<typeof travelAllowanceRowSchema>;

export const travelAllowanceTotalsSchema = z.object({
  uang_jalan: z.string(),
});

export type TravelAllowanceTotals = z.infer<typeof travelAllowanceTotalsSchema>;

export const travelAllowanceResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(travelAllowanceRowSchema),
  meta: paginationMetaSchema,
  totals: travelAllowanceTotalsSchema,
  visible_columns: z.array(z.string()),
});

export type TravelAllowanceResponse = z.infer<typeof travelAllowanceResponseSchema>;
