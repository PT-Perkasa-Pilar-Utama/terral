"use client";

import type { JSX, ReactNode } from "react";
import { TableSortHead } from "@/components/table";
import type { TableSort } from "@/hooks/use-table-sort";
import type { SortDirection } from "@/lib/table-sort";

type SortHeadProps = {
  sort: TableSort;
  /** Value sent to the API as the sort column. */
  column: string;
  /** Direction of the first click. Use "desc" when the default order is already ascending. */
  startDirection?: SortDirection;
  children: ReactNode;
};

/** A sortable column header wired to a page's `useTableSort` state. */
export function SortHead({ sort, column, startDirection, children }: SortHeadProps): JSX.Element {
  return (
    <TableSortHead
      isActive={sort.sortColumn === column}
      sortOrder={sort.sortDirection}
      onSort={() => sort.handleSort(column, startDirection)}
    >
      {children}
    </TableSortHead>
  );
}
