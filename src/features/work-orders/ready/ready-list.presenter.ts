"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { readyListApi } from "./ready-list.api";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";
import { useToast } from "@/hooks/use-toast";
import { useWorkOrderSidebar } from "@/contexts/work-order-sidebar-context";
import { useAuth } from "@/hooks/use-auth";
import { useTableSort } from "@/hooks/use-table-sort";
import type { TableSort } from "@/hooks/use-table-sort";
import { useColumnSearch } from "@/hooks/use-column-search";
import type { ColumnSearch } from "@/hooks/use-column-search";
import { useDateRangeFilter } from "@/hooks/use-date-range-filter";
import type { DateRangeFilter } from "@/hooks/use-date-range-filter";
import { WORK_ORDER_SEARCH_COLUMNS } from "@/features/work-orders/components/search-columns";

export type ReadyListPresenterReturn = {
  data: WorkOrderListItem[];
  isLoading: boolean;
  page: number;
  limit: number;
  totalCount: number;
  setPage: (page: number) => void;
  setLimit: (limit: number) => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  orderDate: DateRangeFilter;
  submittedDate: DateRangeFilter;
  sort: TableSort;
  columnSearch: ColumnSearch;
  userRole?: string | undefined;
  refetch: () => void;
};

export function useReadyListPresenter(): ReadyListPresenterReturn {
  const [data, setData] = useState<WorkOrderListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const resetPage = useCallback(() => setPage(1), []);
  const sort = useTableSort(resetPage);
  const columnSearch = useColumnSearch(WORK_ORDER_SEARCH_COLUMNS, resetPage);
  const orderDate = useDateRangeFilter(resetPage, true);
  const submittedDate = useDateRangeFilter(resetPage);

  const { user } = useAuth();
  const { toast } = useToast();
  const { registerActiveList } = useWorkOrderSidebar();
  const toastRef = useRef(toast);
  toastRef.current = toast;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchList = useCallback(async () => {
    setIsLoading(true);
    const result = await readyListApi.getReady(
      page,
      limit,
      debouncedQuery,
      orderDate.apiFrom,
      orderDate.apiTo,
      sort.sortColumn ?? undefined,
      sort.sortDirection,
      columnSearch.selected,
      submittedDate.apiFrom,
      submittedDate.apiTo,
    );

    if (result.ok) {
      setData(result.data.items);
      setTotalCount(result.data.meta.total);
    } else {
      toastRef.current.error("Gagal memuat daftar SPK");
    }
    setIsLoading(false);
  }, [
    page,
    limit,
    debouncedQuery,
    orderDate.apiFrom,
    orderDate.apiTo,
    sort.sortColumn,
    sort.sortDirection,
    columnSearch.selected,
    submittedDate.apiFrom,
    submittedDate.apiTo,
  ]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  useEffect(() => registerActiveList(fetchList, true), [registerActiveList, fetchList]);

  return {
    data,
    isLoading,
    page,
    limit,
    totalCount,
    setPage,
    setLimit,
    searchQuery,
    setSearchQuery,
    orderDate,
    submittedDate,
    sort,
    columnSearch,
    userRole: user?.role,
    refetch: fetchList,
  };
}
