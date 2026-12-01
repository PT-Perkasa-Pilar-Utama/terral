export type SortDirection = "asc" | "desc";

export type SortState = {
  column: string | null;
  direction: SortDirection | undefined;
};

export const NO_SORT: SortState = { column: null, direction: undefined };

/**
 * Three-way toggle: a new column starts at `startDirection`, the same column
 * goes startDirection -> opposite -> back to the default order (no sort).
 * Columns whose default order is already ascending start at "desc" so the
 * first click visibly changes the list.
 */
export function nextSort(
  prev: SortState,
  column: string,
  startDirection: SortDirection = "asc",
): SortState {
  if (prev.column !== column) return { column, direction: startDirection };
  if (prev.direction === startDirection) {
    return { column, direction: startDirection === "asc" ? "desc" : "asc" };
  }
  return NO_SORT;
}
