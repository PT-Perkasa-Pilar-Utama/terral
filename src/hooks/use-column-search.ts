"use client";

import { useCallback, useState } from "react";
import { orderColumns } from "@/lib/column-search";
import type { SearchColumnOption } from "@/lib/column-search";

export type ColumnSearch = {
  options: readonly SearchColumnOption[];
  selected: string[];
  /** `selected` joined with commas: a stable primitive for hook dependency arrays. */
  key: string;
  /** Replaces the selection. Ignored when the new selection is empty or unchanged. */
  apply: (next: readonly string[]) => void;
};

/**
 * Column selection for a list's search box, all columns ticked by default.
 * `options` must be a module-level constant. `onChange` runs once per applied change;
 * presenters pass `() => setPage(1)` so a new column set starts from the first page.
 * An empty selection is refused because the backend reads it as "search all columns".
 */
export function useColumnSearch(
  options: readonly SearchColumnOption[],
  onChange?: () => void,
): ColumnSearch {
  const [selected, setSelected] = useState<string[]>(() => options.map((o) => o.key));
  const key = selected.join(",");

  const apply = useCallback(
    (next: readonly string[]) => {
      const ordered = orderColumns(next, options);
      if (ordered.length === 0 || ordered.join(",") === key) return;
      setSelected(ordered);
      onChange?.();
    },
    [options, onChange, key],
  );

  return { options, selected, key, apply };
}
