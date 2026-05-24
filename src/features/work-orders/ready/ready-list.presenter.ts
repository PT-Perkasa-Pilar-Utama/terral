"use client";

import { useState, useEffect } from "react";
import { readyListApi } from "./ready-list.api";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

export function useReadyListPresenter(): {
  data: WorkOrderListItem[];
  isLoading: boolean;
  page: number;
  limit: number;
  setPage: (page: number) => void;
  setLimit: (limit: number) => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  dateFrom: string;
  setDateFrom: (val: string) => void;
  dateTo: string;
  setDateTo: (val: string) => void;
  userRole?: string | undefined;
} {
  const [data, setData] = useState<WorkOrderListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchQuery), 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    async function fetchList() {
      setIsLoading(true);
      const result = await readyListApi.getReady(page, limit, debouncedQuery, dateFrom, dateTo);

      if (result.ok) {
        setData(result.data || []);
      } else {
        toast.error("Gagal memuat daftar SPK");
      }
      setIsLoading(false);
    }

    fetchList();
  }, [page, limit, debouncedQuery, dateFrom, dateTo, toast]);

  return {
    data,
    isLoading,
    page,
    limit,
    setPage,
    setLimit,
    searchQuery,
    setSearchQuery,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    userRole: user?.role,
  };
}
