export type SearchColumnOption = {
  /** Value sent to the API in `searchColumns`. */
  key: string;
  /** Display label, taken from the table header. */
  label: string;
};

/** Keeps only the selected keys, in the option (table column) order. */
export function orderColumns(
  selected: readonly string[],
  options: readonly SearchColumnOption[],
): string[] {
  return options.map((o) => o.key).filter((k) => selected.includes(k));
}

/** Ticks or unticks one column in a draft selection. A draft may be empty; applying it may not. */
export function toggleColumn(
  selected: readonly string[],
  options: readonly SearchColumnOption[],
  key: string,
): string[] {
  const next = selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key];
  return orderColumns(next, options);
}
