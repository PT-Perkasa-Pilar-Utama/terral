"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { doneListApi } from "./done-list.api";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useTableSort } from "@/hooks/use-table-sort";
import type { TableSort } from "@/hooks/use-table-sort";

export type DoneListPresenterReturn = {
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
  selectedCustomerId: string | null;
  setSelectedCustomerId: (val: string | null) => void;
  sort: TableSort;
  userRole?: string | undefined;
  refetch: () => void;
};

export function useDoneListPresenter(): DoneListPresenterReturn {
  const [data, setData] = useState<WorkOrderListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  const resetPage = useCallback(() => setPage(1), []);
  const sort = useTableSort(resetPage);

  const { user } = useAuth();
  const { toast } = useToast();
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

  const handleSetSelectedCustomerId = useCallback((val: string | null) => {
    setSelectedCustomerId(val);
    setPage(1);
  }, []);

  const fetchList = useCallback(async () => {
    setIsLoading(true);
    const result = await doneListApi.getDone(
      page,
      limit,
      debouncedQuery,
      dateFrom,
      dateTo,
      selectedCustomerId ?? undefined,
      sort.sortColumn ?? undefined,
      sort.sortDirection,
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
    selectedCustomerId,
    sort.sortColumn,
    sort.sortDirection,
  ]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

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
    selectedCustomerId,
    setSelectedCustomerId: handleSetSelectedCustomerId,
    sort,
    userRole: user?.role,
    refetch: fetchList,
  };
}
