"use client";

import { useCallback, useState } from "react";
import { NO_SORT, nextSort } from "@/lib/table-sort";
import type { SortDirection, SortState } from "@/lib/table-sort";

export type TableSort = {
  sortColumn: string | null;
  sortDirection: SortDirection | undefined;
  handleSort: (column: string, startDirection?: SortDirection) => void;
};

/**
 * Sort state for a list page. `onChange` runs on every toggle; presenters pass
 * `() => setPage(1)` so a new order always starts from the first page.
 */
export function useTableSort(onChange?: () => void): TableSort {
  const [sort, setSort] = useState<SortState>(NO_SORT);

  const handleSort = useCallback(
    (column: string, startDirection?: SortDirection) => {
      setSort((prev) => nextSort(prev, column, startDirection));
      onChange?.();
    },
    [onChange],
  );

  return { sortColumn: sort.column, sortDirection: sort.direction, handleSort };
}
