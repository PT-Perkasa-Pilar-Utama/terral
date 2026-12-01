import type { SQL } from "drizzle-orm";
import { and, or } from "drizzle-orm";
import { tokenizeSearch } from "./utils";

/**
 * Extract query parameters from URLSearchParams.
 * For keys listed in `arrayKeys`, repeated params (`k=a&k=b`) and comma-separated
 * values (`k=a,b`) are normalized into a deduplicated `string[]` (or omitted when empty).
 */
export function extractSearchParams(
  searchParams: URLSearchParams,
  arrayKeys: readonly string[] = [],
): Record<string, unknown> {
  const arrayKeySet = new Set(arrayKeys);
  const rawQuery: Record<string, unknown> = {};

  for (const key of searchParams.keys()) {
    const all = searchParams.getAll(key);
    if (arrayKeySet.has(key)) {
      const normalized = all.flatMap((entry) =>
        entry
          .split(",")
          .map((part) => part.trim())
          .filter((part) => part.length > 0),
      );
      if (normalized.length > 0) {
        rawQuery[key] = Array.from(new Set(normalized));
      }
    } else if (all.length > 1) {
      rawQuery[key] = all;
    } else if (all.length === 1) {
      rawQuery[key] = all[0];
    }
  }

  return rawQuery;
}

/**
 * Build a tokenized AND-of-ORs SQL predicate across selected columns (or all default columns
 * when `selectedColumns` is absent or empty). Never emits an empty `and()`/`or()`.
 */
export function buildScopedTokenSearch<K extends string>(
  query: string,
  columnMap: Record<K, (token: string) => SQL>,
  defaultColumns: readonly K[],
  selectedColumns?: readonly K[] | undefined,
): SQL | undefined {
  const tokens = tokenizeSearch(query);
  if (tokens.length === 0) return undefined;

  const activeColumns =
    selectedColumns && selectedColumns.length > 0 ? selectedColumns : defaultColumns;
  if (activeColumns.length === 0) return undefined;

  return and(
    ...tokens.map((token) => {
      const predicates = activeColumns.map((col) => columnMap[col](token));
      return predicates.length === 1 ? predicates[0] : or(...predicates);
    }),
  );
}

/**
 * Produce a deterministic cache-key fragment for optional `searchColumns`.
 */
export function canonicalizeSearchColumns(columns?: readonly string[] | undefined): string {
  if (!columns || columns.length === 0) return "";
  return Array.from(new Set(columns)).sort().join(",");
}
