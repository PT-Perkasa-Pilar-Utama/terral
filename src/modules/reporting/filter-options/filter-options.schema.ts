import { z } from "zod";
import { REPORT_TYPES } from "../reporting.schema";
import type { ReportType } from "../reporting.schema";

export { REPORT_TYPES };
export type { ReportType };

export const FILTER_TYPES = [
  "supplier",
  "customer",
  "driver",
  "origin",
  "destination",
  "vehicle_category",
  "material",
] as const;

export type FilterType = (typeof FILTER_TYPES)[number];

export const VALID_FILTERS_PER_REPORT: Record<ReportType, readonly FilterType[]> = {
  "purchase-haulage": ["supplier", "origin", "destination", "vehicle_category"],
  "purchase-material": ["origin", "material"],
  "sale-material": ["customer", "vehicle_category", "material"],
  "sale-haulage": ["customer", "origin", "destination", "vehicle_category"],
  "travel-allowance": ["driver", "vehicle_category", "origin", "destination"],
};

export type FilterParamKey =
  | "supplier_id"
  | "customer_id"
  | "driver_id"
  | "origin_id"
  | "destination_id"
  | "vehicle_category_id"
  | "material_id";

export const REQUIRED_ANCESTORS_PER_REPORT_FILTER: Record<
  ReportType,
  Partial<Record<FilterType, readonly FilterParamKey[]>>
> = {
  "purchase-haulage": {
    supplier: [],
    origin: ["supplier_id"],
    destination: ["supplier_id", "origin_id"],
    vehicle_category: ["supplier_id", "origin_id", "destination_id"],
  },
  "purchase-material": {
    origin: [],
    material: ["origin_id"],
  },
  "sale-material": {
    customer: [],
    vehicle_category: ["customer_id"],
    material: ["customer_id"],
  },
  "sale-haulage": {
    customer: [],
    origin: ["customer_id"],
    destination: ["customer_id", "origin_id"],
    vehicle_category: ["customer_id", "origin_id", "destination_id"],
  },
  "travel-allowance": {
    driver: [],
    vehicle_category: ["driver_id"],
    origin: ["driver_id"],
    destination: ["driver_id", "origin_id"],
  },
};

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
