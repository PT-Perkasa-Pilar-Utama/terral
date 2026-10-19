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

// Non-relational sort whitelist for purchase-haulage
export const PURCHASE_HAULAGE_SORT_COLUMNS = [
  "tanggal",
  "no_sj_bds",
  "qty_ton",
  "qty_m3",
  "harsat",
  "dpp",
  "ppn",
  "total",
] as const;

export type PurchaseHaulageSortColumn = (typeof PURCHASE_HAULAGE_SORT_COLUMNS)[number];

export const paginationMetaSchema = z.object({
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  total: z.number().int().min(0),
});

export type PaginationMeta = z.infer<typeof paginationMetaSchema>;
