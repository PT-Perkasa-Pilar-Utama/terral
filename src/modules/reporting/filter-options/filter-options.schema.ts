import { z } from "zod";
import { REPORT_TYPES, uuidArrayTransform } from "../reporting.schema";
import type { ReportType } from "../reporting.schema";
import {
  FILTER_TYPES,
  VALID_FILTERS_PER_REPORT,
  REQUIRED_ANCESTORS_PER_REPORT_FILTER,
} from "../reporting-cascade";
import type { FilterType, FilterParamKey } from "../reporting-cascade";

export {
  REPORT_TYPES,
  FILTER_TYPES,
  VALID_FILTERS_PER_REPORT,
  REQUIRED_ANCESTORS_PER_REPORT_FILTER,
};
export type { ReportType, FilterType, FilterParamKey };

export const filterOptionsQuerySchema = z.object({
  filter: z.enum(FILTER_TYPES, {
    message: "Filter dropdown tidak valid",
  }),
  date_from: z.string().min(1, "Tanggal awal wajib diisi"),
  date_to: z.string().min(1, "Tanggal akhir wajib diisi"),
  supplier_id: uuidArrayTransform,
  customer_id: uuidArrayTransform,
  driver_id: uuidArrayTransform,
  origin_id: uuidArrayTransform,
  destination_id: uuidArrayTransform,
  vehicle_category_id: uuidArrayTransform,
  material_id: uuidArrayTransform,
  q: z.string().optional(),
});

export type FilterOptionsQueryInput = z.infer<typeof filterOptionsQuerySchema>;

export const filterOptionItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
});

export type FilterOptionItem = z.infer<typeof filterOptionItemSchema>;

export const filterOptionsResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(filterOptionItemSchema),
  meta: z.object({
    total: z.number().int().min(0),
  }),
});

export type FilterOptionsResponse = z.infer<typeof filterOptionsResponseSchema>;
