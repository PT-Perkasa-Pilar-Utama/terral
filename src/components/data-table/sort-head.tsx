"use client";

import type { JSX, ReactNode } from "react";
import { TableSortHead } from "@/components/table";
import type { TableSort } from "@/hooks/use-table-sort";

type SortHeadProps = {
  sort: TableSort;
  /** Value sent to the API as the sort column. */
  column: string;
  children: ReactNode;
};

/** A sortable column header wired to a page's `useTableSort` state. */
export function SortHead({ sort, column, children }: SortHeadProps): JSX.Element {
  return (
    <TableSortHead
      isActive={sort.sortColumn === column}
      sortOrder={sort.sortDirection}
      onSort={() => sort.handleSort(column)}
    >
      {children}
    </TableSortHead>
  );
}
