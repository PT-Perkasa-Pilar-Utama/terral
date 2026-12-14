"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { doneListApi } from "./done-list.api";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";
import { useToast } from "@/hooks/use-toast";
import { useWorkOrderSidebar } from "@/contexts/work-order-sidebar-context";
import { useAuth } from "@/hooks/use-auth";
import { useTableSort } from "@/hooks/use-table-sort";
import type { TableSort } from "@/hooks/use-table-sort";
import { useDateRangeFilter } from "@/hooks/use-date-range-filter";
import type { DateRangeFilter } from "@/hooks/use-date-range-filter";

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
  orderDate: DateRangeFilter;
  submittedDate: DateRangeFilter;
  completedDate: DateRangeFilter;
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
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  const resetPage = useCallback(() => setPage(1), []);
  const sort = useTableSort(resetPage);
  const orderDate = useDateRangeFilter(resetPage, true);
  const submittedDate = useDateRangeFilter(resetPage);
  const completedDate = useDateRangeFilter(resetPage);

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
      orderDate.apiFrom,
      orderDate.apiTo,
      selectedCustomerId ?? undefined,
      sort.sortColumn ?? undefined,
      sort.sortDirection,
      submittedDate.apiFrom,
      submittedDate.apiTo,
      completedDate.apiFrom,
      completedDate.apiTo,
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
    selectedCustomerId,
    sort.sortColumn,
    sort.sortDirection,
    submittedDate.apiFrom,
    submittedDate.apiTo,
    completedDate.apiFrom,
    completedDate.apiTo,
  ]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  useEffect(() => registerActiveList(fetchList, false), [registerActiveList, fetchList]);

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
    completedDate,
    selectedCustomerId,
    setSelectedCustomerId: handleSetSelectedCustomerId,
    sort,
    userRole: user?.role,
    refetch: fetchList,
  };
}
