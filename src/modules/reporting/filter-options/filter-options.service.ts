import { ValidationError } from "@/lib/errors";
import { validateDateWindow } from "../reporting-date";
import { reportingRepository } from "../reporting.repository";
import {
  REPORT_TYPES,
  VALID_FILTERS_PER_REPORT,
  REQUIRED_ANCESTORS_PER_REPORT_FILTER,
} from "./filter-options.schema";
import type {
  FilterOptionsQueryInput,
  FilterOptionsResponse,
  ReportType,
} from "./filter-options.schema";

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

  const options = await reportingRepository.findFilterOptions({
    ...params,
    report,
  });

  return {
    success: true,
    data: options,
    meta: { total: options.length },
  };
}
