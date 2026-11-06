import type { ReportType } from "./reporting.schema";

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

// The filter that starts each report's cascade. It never gates the filters
// below it, and no child selection narrows its own options. purchase-material
// exposes its supplier as the `origin` filter.
export const ROOT_FILTER_PER_REPORT: Record<ReportType, FilterType> = {
  "purchase-haulage": "supplier",
  "purchase-material": "origin",
  "sale-material": "customer",
  "sale-haulage": "customer",
  "travel-allowance": "driver",
};

// Single source of truth for cascading filter ancestor requirements across
// both reporting queries (via cascadeEntityFilters) and filter-options dropdowns.
// The root filter is not listed: the first child stays selectable while the
// root is "Semua" (client request 2026-11-05), but deeper filters still wait
// for their direct parents.
export const REQUIRED_ANCESTORS_PER_REPORT_FILTER: Record<
  ReportType,
  Partial<Record<FilterType, readonly FilterParamKey[]>>
> = {
  "purchase-haulage": {
    supplier: [],
    origin: [],
    destination: ["origin_id"],
    vehicle_category: ["origin_id", "destination_id"],
  },
  "purchase-material": {
    origin: [],
    material: [],
  },
  "sale-material": {
    customer: [],
    vehicle_category: [],
    material: [],
  },
  "sale-haulage": {
    customer: [],
    origin: [],
    destination: ["origin_id"],
    vehicle_category: ["origin_id", "destination_id"],
  },
  "travel-allowance": {
    driver: [],
    vehicle_category: [],
    origin: [],
    destination: ["origin_id"],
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

// Filters whose selection may narrow the options of `filter`. Options narrow
// top-down only: by the root filter and the direct chain above, never by a
// child or a sibling branch, and the root filter is never narrowed at all.
export function resolveAllowedNarrowingParams(
  report: ReportType,
  filter: FilterType,
): readonly FilterParamKey[] {
  const root = ROOT_FILTER_PER_REPORT[report];
  if (filter === root) return [];
  return [
    FILTER_TYPE_TO_PARAM[root],
    ...(REQUIRED_ANCESTORS_PER_REPORT_FILTER[report][filter] ?? []),
  ];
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
