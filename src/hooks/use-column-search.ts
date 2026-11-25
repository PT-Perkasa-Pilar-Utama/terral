"use client";

import { useCallback, useState } from "react";
import { toggleColumn } from "@/lib/column-search";
import type { SearchColumnOption } from "@/lib/column-search";

export type ColumnSearch = {
  options: readonly SearchColumnOption[];
  selected: string[];
  /** `selected` joined with commas: a stable primitive for hook dependency arrays. */
  key: string;
  toggle: (key: string) => void;
};

/**
 * Column selection for a list's search box, all columns ticked by default.
 * `options` must be a module-level constant. `onChange` runs on every toggle;
 * presenters pass `() => setPage(1)` so a new column set starts from the first page.
 */
export function useColumnSearch(
  options: readonly SearchColumnOption[],
  onChange?: () => void,
): ColumnSearch {
  const [selected, setSelected] = useState<string[]>(() => options.map((o) => o.key));

  const toggle = useCallback(
    (key: string) => {
      setSelected((prev) => toggleColumn(prev, options, key));
      onChange?.();
    },
    [options, onChange],
  );

  return { options, selected, key: selected.join(","), toggle };
}
