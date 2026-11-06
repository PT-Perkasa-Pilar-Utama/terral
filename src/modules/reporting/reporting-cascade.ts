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
// below it, and no child or sibling selection narrows its own options. purchase-material
// exposes its supplier as the `origin` filter.
export const ROOT_FILTER_PER_REPORT: Record<ReportType, FilterType> = {
  "purchase-haulage": "supplier",
  "purchase-material": "origin",
  "sale-material": "customer",
  "sale-haulage": "customer",
  "travel-allowance": "driver",
};

// Ancestors a filter must have selected before its selection is honored. Empty
// for every filter: all child filters stay selectable while their parent is
// "Semua" (Issue #326, client meeting 2026-11-05), so a child selection is applied
// to the report query and its dropdown lists every option in the date window.
// Kept as a per-report registry of filters for cascadeEntityFilters and the schema.
export const REQUIRED_ANCESTORS_PER_REPORT_FILTER: Record<
  ReportType,
  Partial<Record<FilterType, readonly FilterParamKey[]>>
> = {
  "purchase-haulage": { supplier: [], origin: [], destination: [], vehicle_category: [] },
  "purchase-material": { origin: [], material: [] },
  "sale-material": { customer: [], vehicle_category: [], material: [] },
  "sale-haulage": { customer: [], origin: [], destination: [], vehicle_category: [] },
  "travel-allowance": { driver: [], vehicle_category: [], origin: [], destination: [] },
};

// Filters above each filter in the route chain. Their selections narrow the
// options of the filter (top-down) but never gate it.
const CHAIN_NARROWING_PER_REPORT_FILTER: Record<
  ReportType,
  Partial<Record<FilterType, readonly FilterParamKey[]>>
> = {
  "purchase-haulage": {
    destination: ["origin_id"],
    vehicle_category: ["origin_id", "destination_id"],
  },
  "purchase-material": {},
  "sale-material": {},
  "sale-haulage": {
    destination: ["origin_id"],
    vehicle_category: ["origin_id", "destination_id"],
  },
  "travel-allowance": {
    destination: ["origin_id"],
  },
};

// Whitelisted sibling (cross-branch) narrowing. Only sale-material and
// travel-allowance narrow two-way; the other reports stay strictly top-down.
export const NARROWING_FILTERS_PER_REPORT_FILTER: Record<
  ReportType,
  Partial<Record<FilterType, readonly FilterParamKey[]>>
> = {
  "purchase-haulage": {},
  "purchase-material": {},
  "sale-haulage": {},
  "sale-material": {
    material: ["vehicle_category_id"],
    vehicle_category: ["material_id"],
  },
  "travel-allowance": {
    origin: ["vehicle_category_id"],
    vehicle_category: ["origin_id"],
    destination: ["vehicle_category_id"],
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

// Filters whose selection may narrow the options of `filter`: the root filter,
// the route chain above it and the whitelisted siblings. A root filter is never
// narrowed, and every other filter is never narrowed by its own descendants.
export function resolveAllowedNarrowingParams(
  report: ReportType,
  filter: FilterType,
): readonly FilterParamKey[] {
  const root = ROOT_FILTER_PER_REPORT[report];
  if (filter === root) return [];
  return [
    ...new Set<FilterParamKey>([
      FILTER_TYPE_TO_PARAM[root],
      ...(CHAIN_NARROWING_PER_REPORT_FILTER[report][filter] ?? []),
      ...(NARROWING_FILTERS_PER_REPORT_FILTER[report][filter] ?? []),
    ]),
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
