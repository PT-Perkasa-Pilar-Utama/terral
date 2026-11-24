export type SortDirection = "asc" | "desc";

export type SortState = {
  column: string | null;
  direction: SortDirection | undefined;
};

export const NO_SORT: SortState = { column: null, direction: undefined };

/**
 * Three-way toggle: a new column starts ascending, the same column goes
 * asc -> desc -> back to the default order (no sort).
 */
export function nextSort(prev: SortState, column: string): SortState {
  if (prev.column !== column) return { column, direction: "asc" };
  if (prev.direction === "asc") return { column, direction: "desc" };
  return NO_SORT;
}
