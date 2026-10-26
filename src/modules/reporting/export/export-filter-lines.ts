import { QUANTITY_TYPE_LABELS, REPORT_FILTER_DEFS } from "./export.constants";
import type { ReportType } from "./export.constants";
import type { ReportingExportQuery } from "./export.schema";
import { displayName } from "./export-mappers";
import { EMPTY_VALUE } from "./export-styles";
import type { FilterLine } from "./export-workbook.types";
import { reportingRepository } from "../reporting.repository";
import type { EntityNameKind } from "../reporting.repository";
import type { QueryClient } from "../reporting-repository-impl/types";

// A single selection is tagged "(SATU)" like the client template; several
// selections are listed comma-separated; none falls back to "SEMUA ...".
const SINGLE_SELECTION_SUFFIX = "(SATU)";
const DATE_RANGE_SEPARATOR = " - ";
const YEAR_SUFFIX_LENGTH = 2;

/** Formats `YYYY-MM-DD` as `DD/MM/YY`, the date style of the template header. */
export function formatFilterDate(isoDate: string): string {
  const [year = "", month = "", day = ""] = isoDate.split("-");
  return `${day}/${month}/${year.slice(-YEAR_SUFFIX_LENGTH)}`;
}

export function formatSelection(names: string[], allValue: string): string {
  if (names.length === 0) return allValue;
  if (names.length === 1) return `${names[0]} ${SINGLE_SELECTION_SUFFIX}`;
  return names.join(", ");
}

/**
 * Resolves selected ids to display names, in selection order. An id with no
 * matching record shows the empty-name placeholder, so the header keeps the
 * selection without printing an internal id.
 */
async function resolveFilterEntityNames(
  kind: EntityNameKind,
  ids: string[] | undefined,
  client: QueryClient,
): Promise<string[]> {
  if (!ids || ids.length === 0) return [];

  const rows = await reportingRepository.findEntityNamesByIds(kind, ids, client);
  const nameById = new Map(rows.map((row) => [row.id, displayName(row.name)]));
  return ids.map((id) => nameById.get(id) ?? EMPTY_VALUE);
}

export async function buildExportFilterLines(
  report: ReportType,
  filters: ReportingExportQuery,
  client: QueryClient,
): Promise<FilterLine[]> {
  const lines: FilterLine[] = [];

  for (const def of REPORT_FILTER_DEFS[report]) {
    if (def.kind === "date") {
      const value = `${formatFilterDate(filters.date_from)}${DATE_RANGE_SEPARATOR}${formatFilterDate(filters.date_to)}`;
      lines.push({ label: def.label, value });
      continue;
    }

    if (def.kind === "quantity_type") {
      lines.push({ label: def.label, value: QUANTITY_TYPE_LABELS[filters.quantity_type ?? "all"] });
      continue;
    }

    const names = await resolveFilterEntityNames(def.entityType, filters[def.key], client);
    lines.push({ label: def.label, value: formatSelection(names, def.allValue) });
  }

  return lines;
}
