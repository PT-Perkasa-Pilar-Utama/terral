"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { ongoingListApi } from "./ongoing-list.api";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";
import { useAuth } from "@/hooks/use-auth";
import { useTableSort } from "@/hooks/use-table-sort";
import type { TableSort } from "@/hooks/use-table-sort";
import { useColumnSearch } from "@/hooks/use-column-search";
import type { ColumnSearch } from "@/hooks/use-column-search";
import { WORK_ORDER_SEARCH_COLUMNS } from "@/features/work-orders/components/search-columns";
import { useToast } from "@/hooks/use-toast";
import { useWorkOrderSidebar } from "@/contexts/work-order-sidebar-context";

export type OngoingListPresenterReturn = {
  data: WorkOrderListItem[];
  isLoading: boolean;
  page: number;
  limit: number;
  totalCount: number;
  setPage: (page: number) => void;
  setLimit: (limit: number) => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  dateFrom: string;
  setDateFrom: (val: string) => void;
  dateTo: string;
  setDateTo: (val: string) => void;
  sort: TableSort;
  columnSearch: ColumnSearch;
  userRole?: string | undefined;
  refetch: () => void;
};

export function useOngoingListPresenter(): OngoingListPresenterReturn {
  const [data, setData] = useState<WorkOrderListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const resetPage = useCallback(() => setPage(1), []);
  const sort = useTableSort(resetPage);
  const columnSearch = useColumnSearch(WORK_ORDER_SEARCH_COLUMNS, resetPage);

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

  const handleSetDateFrom = useCallback((val: string) => {
    setDateFrom(val);
    setPage(1);
  }, []);

  const handleSetDateTo = useCallback((val: string) => {
    setDateTo(val);
    setPage(1);
  }, []);

  const fetchList = useCallback(async () => {
    setIsLoading(true);
    const result = await ongoingListApi.getOngoing(
      page,
      limit,
      debouncedQuery,
      dateFrom,
      dateTo,
      sort.sortColumn ?? undefined,
      sort.sortDirection,
      columnSearch.selected,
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
    dateFrom,
    dateTo,
    sort.sortColumn,
    sort.sortDirection,
    columnSearch.selected,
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
    dateFrom,
    setDateFrom: handleSetDateFrom,
    dateTo,
    setDateTo: handleSetDateTo,
    sort,
    columnSearch,
    userRole: user?.role,
    refetch: fetchList,
  };
}
