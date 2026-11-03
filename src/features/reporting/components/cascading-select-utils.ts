// A multi-select must hold at least this many options before "every option
// picked" counts as "Semua". With a single option, picking it is a real
// one-value filter (it also drives column auto-hide), not "all".
export const MIN_OPTIONS_FOR_ALL = 2;

export function toFilterSlug(label: string): string {
  return label.trim().toLowerCase().replace(/\s+/g, "-");
}

/**
 * True when the selection covers every option listed in the dropdown.
 * Picking all listed options applies no filter, so it is treated exactly like
 * choosing "Semua": the selection collapses to empty and dependent filters
 * stay disabled.
 *
 * `options` is only the full list while no search is active, so a filtered
 * list never counts as "all".
 */
export function selectsAllOptions(
  options: ReadonlyArray<{ id: string }>,
  selectedIds: readonly string[],
  search: string,
): boolean {
  if (search.trim() !== "") return false;
  if (options.length < MIN_OPTIONS_FOR_ALL) return false;
  return options.every((option) => selectedIds.includes(option.id));
}
