export type SearchColumnOption = {
  /** Value sent to the API in `searchColumns`. */
  key: string;
  /** Display label, taken from the table header. */
  label: string;
};

/**
 * Toggles one column in the selection. The selection never becomes empty (an empty
 * `searchColumns` means "search all columns" to the backend), and it keeps the option order.
 */
export function toggleColumn(
  selected: readonly string[],
  options: readonly SearchColumnOption[],
  key: string,
): string[] {
  const next = selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key];
  if (next.length === 0) return [...selected];
  return options.map((o) => o.key).filter((k) => next.includes(k));
}
