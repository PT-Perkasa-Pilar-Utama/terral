import { z } from "zod";

export const REPORT_TYPES = [
  "purchase-haulage",
  "purchase-material",
  "sale-material",
  "sale-haulage",
  "travel-allowance",
] as const;

export type ReportType = (typeof REPORT_TYPES)[number];

export const SORT_ORDER_ENUM = ["asc", "desc"] as const;
export type SortOrder = (typeof SORT_ORDER_ENUM)[number];

// Non-relational sort whitelist for purchase-haulage (financial columns deferred until sourced)
export const PURCHASE_HAULAGE_SORT_COLUMNS = ["tanggal", "no_sj_bds", "qty_ton", "qty_m3"] as const;

export type PurchaseHaulageSortColumn = (typeof PURCHASE_HAULAGE_SORT_COLUMNS)[number];

// Non-relational sort whitelist for purchase-material (financial columns deferred until sourced)
export const PURCHASE_MATERIAL_SORT_COLUMNS = [
  "tanggal",
  "no_do_bds",
  "no_sj_bds",
  "qty_ton",
  "qty_m3",
] as const;

// Non-relational sort whitelist for travel-allowance
export const TRAVEL_ALLOWANCE_SORT_COLUMNS = ["tanggal", "no_sj_bds", "uang_jalan"] as const;

export type TravelAllowanceSortColumn = (typeof TRAVEL_ALLOWANCE_SORT_COLUMNS)[number];

// Non-relational sort whitelist for sale-material (financial columns deferred until sourced)
export const SALE_MATERIAL_SORT_COLUMNS = ["tanggal", "no_sj_bds", "qty_ton", "qty_m3"] as const;

export type SaleMaterialSortColumn = (typeof SALE_MATERIAL_SORT_COLUMNS)[number];

// Non-relational sort whitelist for sale-haulage (financial columns deferred until sourced)
export const SALE_HAULAGE_SORT_COLUMNS = [
  "tanggal",
  "no_sj_bds",
  "qty_loading_ton",
  "qty_loading_m3",
  "qty_unloading_ton",
  "qty_unloading_m3",
  "selisih_ton",
  "selisih_m3",
] as const;

export type SaleHaulageSortColumn = (typeof SALE_HAULAGE_SORT_COLUMNS)[number];

export const paginationMetaSchema = z.object({
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  total: z.number().int().min(0),
});

export type PaginationMeta = z.infer<typeof paginationMetaSchema>;
