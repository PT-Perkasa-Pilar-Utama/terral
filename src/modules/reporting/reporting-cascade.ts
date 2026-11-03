import type { ReportType } from "./reporting.schema";

// Filters that do not gate a dropdown but still narrow the report rows once
// their own ancestors are set. Options must honor them, otherwise a dropdown
// can offer values that the report then shows as "Data tidak ditemukan".
export const NARROWING_FILTERS_PER_REPORT_FILTER: Record<
  ReportType,
  Partial<Record<FilterType, readonly FilterParamKey[]>>
> = {
  "purchase-haulage": {},
  "purchase-material": {},
  "sale-material": {
    material: ["vehicle_category_id"],
    vehicle_category: ["material_id"],
  },
  "sale-haulage": {},
  "travel-allowance": {
    vehicle_category: ["origin_id"],
    origin: ["vehicle_category_id"],
    destination: ["vehicle_category_id"],
  },
};

// Entity filters as the request schemas parse them. `undefined` means the
// filter does not narrow the report.
export type EntityFilterValues = {
  supplier_id?: string[] | undefined;
  customer_id?: string[] | undefined;
  driver_id?: string[] | undefined;
  origin_id?: string[] | undefined;
  destination_id?: string[] | undefined;
  vehicle_category_id?: string[] | undefined;
  material_id?: string[] | undefined;
};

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

export type FilterParamKey =
  | "supplier_id"
  | "customer_id"
  | "driver_id"
  | "origin_id"
  | "destination_id"
  | "vehicle_category_id"
  | "material_id";

export const FILTER_TYPE_TO_PARAM: Record<FilterType, FilterParamKey> = {
  supplier: "supplier_id",
  customer: "customer_id",
  driver: "driver_id",
  origin: "origin_id",
  destination: "destination_id",
  vehicle_category: "vehicle_category_id",
  material: "material_id",
};

export const FILTER_PARAM_TO_TYPE: Record<FilterParamKey, FilterType> = {
  supplier_id: "supplier",
  customer_id: "customer",
  driver_id: "driver",
  origin_id: "origin",
  destination_id: "destination",
  vehicle_category_id: "vehicle_category",
  material_id: "material",
};

export const VALID_FILTERS_PER_REPORT: Record<ReportType, readonly FilterType[]> = {
  "purchase-haulage": ["supplier", "origin", "destination", "vehicle_category"],
  "purchase-material": ["origin", "material"],
  "sale-material": ["customer", "vehicle_category", "material"],
  "sale-haulage": ["customer", "origin", "destination", "vehicle_category"],
  "travel-allowance": ["driver", "vehicle_category", "origin", "destination"],
};

// Single source of truth for cascading filter ancestor requirements across
// both reporting queries (via cascadeEntityFilters) and filter-options dropdowns.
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

// An empty selection is the same as no selection.
function honored(ids: string[] | undefined): string[] | undefined {
  return ids && ids.length > 0 ? ids : undefined;
}

export function cascadeEntityFilters(
  report: ReportType,
  filters: EntityFilterValues,
): EntityFilterValues {
  const reportRules = REQUIRED_ANCESTORS_PER_REPORT_FILTER[report];
  const result: EntityFilterValues = {};

  for (const [filterType, requiredAncestors] of Object.entries(reportRules) as [
    FilterType,
    readonly FilterParamKey[],
  ][]) {
    const paramKey = FILTER_TYPE_TO_PARAM[filterType];
    const val = honored(filters[paramKey]);
    if (!val) {
      result[paramKey] = undefined;
      continue;
    }
    const hasAllAncestors = requiredAncestors.every((ancestorKey) =>
      Boolean(honored(result[ancestorKey] ?? filters[ancestorKey])),
    );
    result[paramKey] = hasAllAncestors ? val : undefined;
  }

  return result;
}

export function purchaseHaulageCascade(filters: EntityFilterValues): EntityFilterValues {
  return cascadeEntityFilters("purchase-haulage", filters);
}

export function saleHaulageCascade(filters: EntityFilterValues): EntityFilterValues {
  return cascadeEntityFilters("sale-haulage", filters);
}

export function saleMaterialCascade(filters: EntityFilterValues): EntityFilterValues {
  return cascadeEntityFilters("sale-material", filters);
}

export function purchaseMaterialCascade(filters: EntityFilterValues): EntityFilterValues {
  return cascadeEntityFilters("purchase-material", filters);
}

export function travelAllowanceCascade(filters: EntityFilterValues): EntityFilterValues {
  return cascadeEntityFilters("travel-allowance", filters);
}
