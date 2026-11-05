import { ValidationError } from "@/lib/errors";
import { validateDateWindow } from "../reporting-date";
import { reportingRepository } from "../reporting.repository";
import { FILTER_TYPE_TO_PARAM } from "../reporting-cascade";
import { REPORT_TYPES, VALID_FILTERS_PER_REPORT } from "./filter-options.schema";
import type {
  FilterOptionsQueryInput,
  FilterOptionsResponse,
  FilterParamKey,
  ReportType,
} from "./filter-options.schema";

// Keeps the selections of the given filters and clears every other filter id.
function scopeToFilters(
  params: FilterOptionsQueryInput,
  kept: readonly FilterParamKey[],
): Pick<FilterOptionsQueryInput, FilterParamKey> {
  return {
    supplier_id: kept.includes("supplier_id") ? params.supplier_id : undefined,
    customer_id: kept.includes("customer_id") ? params.customer_id : undefined,
    driver_id: kept.includes("driver_id") ? params.driver_id : undefined,
    origin_id: kept.includes("origin_id") ? params.origin_id : undefined,
    destination_id: kept.includes("destination_id") ? params.destination_id : undefined,
    vehicle_category_id: kept.includes("vehicle_category_id")
      ? params.vehicle_category_id
      : undefined,
    material_id: kept.includes("material_id") ? params.material_id : undefined,
  };
}

/**
 * Service to resolve cascading filter options for reporting dropdowns.
 * No parent is required, and every dropdown narrows by all the other filters
 * of the same report that are selected, in either direction of the chain.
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

  // The report applies every selected filter to the same rows, so options narrow
  // by all of them, otherwise a dropdown could offer a value the report would show
  // as "Data tidak ditemukan". A dropdown never narrows by its own selection, or
  // the values already picked would vanish from its list.
  const ownParam = FILTER_TYPE_TO_PARAM[params.filter];
  const scopeParams = validFilters
    .map((filterType) => FILTER_TYPE_TO_PARAM[filterType])
    .filter((param) => param !== ownParam);

  const options = await reportingRepository.findFilterOptions({
    ...params,
    ...scopeToFilters(params, scopeParams),
    report,
  });

  return {
    success: true,
    data: options,
    meta: { total: options.length },
  };
}
