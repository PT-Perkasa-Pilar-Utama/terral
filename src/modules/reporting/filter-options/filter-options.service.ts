import { ValidationError } from "@/lib/errors";
import { validateDateWindow } from "../reporting-date";
import { reportingRepository } from "../reporting.repository";
import { NARROWING_FILTERS_PER_REPORT_FILTER } from "../reporting-cascade";
import {
  REPORT_TYPES,
  VALID_FILTERS_PER_REPORT,
  REQUIRED_ANCESTORS_PER_REPORT_FILTER,
} from "./filter-options.schema";
import type {
  FilterOptionsQueryInput,
  FilterOptionsResponse,
  FilterParamKey,
  ReportType,
} from "./filter-options.schema";

// Keeps the selections of the given ancestors and clears every other filter id.
function scopeToAncestors(
  params: FilterOptionsQueryInput,
  ancestors: readonly FilterParamKey[],
): Pick<FilterOptionsQueryInput, FilterParamKey> {
  return {
    supplier_id: ancestors.includes("supplier_id") ? params.supplier_id : undefined,
    customer_id: ancestors.includes("customer_id") ? params.customer_id : undefined,
    driver_id: ancestors.includes("driver_id") ? params.driver_id : undefined,
    origin_id: ancestors.includes("origin_id") ? params.origin_id : undefined,
    destination_id: ancestors.includes("destination_id") ? params.destination_id : undefined,
    vehicle_category_id: ancestors.includes("vehicle_category_id")
      ? params.vehicle_category_id
      : undefined,
    material_id: ancestors.includes("material_id") ? params.material_id : undefined,
  };
}

/**
 * Service to resolve cascading filter options for reporting dropdowns.
 * Returns empty list with 200 when a required ancestor is unset (AC-R04.04, AC-R04.05).
 */
export async function filterOptionsService(
  report: ReportType,
  params: FilterOptionsQueryInput,
): Promise<FilterOptionsResponse> {
  if (!REPORT_TYPES.includes(report)) {
    throw new ValidationError("Jenis laporan tidak valid");
  }

  const validFilters = VALID_FILTERS_PER_REPORT[report];
  if (!validFilters || !validFilters.includes(params.filter)) {
    throw new ValidationError("Filter tidak valid untuk laporan ini");
  }

  // Validates the 62-day reporting window
  validateDateWindow(params.date_from, params.date_to);

  // Check required cascading ancestors
  const requiredAncestors = REQUIRED_ANCESTORS_PER_REPORT_FILTER[report]?.[params.filter] ?? [];
  const hasAllRequiredAncestors = requiredAncestors.every((ancestorKey) => {
    const val = params[ancestorKey];
    return Array.isArray(val) && val.length > 0;
  });

  if (!hasAllRequiredAncestors) {
    return {
      success: true,
      data: [],
      meta: { total: 0 },
    };
  }

  // Options narrow by the parents that gate this filter, plus the filters the
  // report itself applies to the same rows (NARROWING_FILTERS_PER_REPORT_FILTER),
  // so a dropdown never offers a value the report would show as "Data tidak
  // ditemukan". A selection on an unrelated filter still cannot hide valid options.
  const narrowing = NARROWING_FILTERS_PER_REPORT_FILTER[report]?.[params.filter] ?? [];
  const options = await reportingRepository.findFilterOptions({
    ...params,
    ...scopeToAncestors(params, [...requiredAncestors, ...narrowing]),
    report,
  });

  return {
    success: true,
    data: options,
    meta: { total: options.length },
  };
}
