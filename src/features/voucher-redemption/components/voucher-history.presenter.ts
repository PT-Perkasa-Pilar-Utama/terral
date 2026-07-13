"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { voucherRedemptionApi } from "../voucher-redemption.api";
import type { VoucherHistoryResponseData } from "../voucher-redemption.api";

export type VoucherRedemptionRow = {
  id: string;
  workOrderId: string;
  type: "primary" | "additional";
  voucherNumber: string;
  issuedAt: string;
  status: "active" | "redeemed" | "invalidated";
  redeemedAt: string | null;
  receivedByName: string;
  redeemedByName: string;
};

export type VoucherHistoryTotals = {
  totalRedemptionsCount: number;
  totalRedeemedAmount: number;
};

const EMPTY_TOTALS: VoucherHistoryTotals = {
  totalRedemptionsCount: 0,
  totalRedeemedAmount: 0,
};

const DEFAULT_PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 400;
const FIRST_PAGE = 1;

function mapResponse(data: VoucherHistoryResponseData): {
  items: VoucherRedemptionRow[];
  totals: VoucherHistoryTotals;
} {
  return {
    items: (data.items ?? []).map((row) => ({
      id: row.id,
      workOrderId: row.work_order_id,
      type: row.type,
      voucherNumber: row.voucher_number,
      issuedAt: row.issued_at,
      status: row.status,
      redeemedAt: row.redeemed_at ?? null,
      receivedByName: row.received_by_name ?? "-",
      redeemedByName: row.redeemed_by_name ?? "-",
    })),
    totals: {
      totalRedemptionsCount: data.totals?.total_redemptions_count ?? 0,
      totalRedeemedAmount: data.totals?.total_redeemed_amount ?? 0,
    },
  };
}

export function useVoucherHistoryPresenter(): {
  items: VoucherRedemptionRow[];
  totals: VoucherHistoryTotals;
  isLoading: boolean;
  error: string | null;
  search: string;
  page: number;
  pageSize: number;
  totalPages: number;
  handleSearchChange: (value: string) => void;
  handlePageChange: (page: number) => void;
  refetch: () => void;
} {
  const [items, setItems] = useState<VoucherRedemptionRow[]>([]);
  const [totals, setTotals] = useState<VoucherHistoryTotals>(EMPTY_TOTALS);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(FIRST_PAGE);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const totalPages = Math.max(1, Math.ceil(totals.totalRedemptionsCount / DEFAULT_PAGE_SIZE));

  const fetchHistory = useCallback(async (query: string, pageToFetch: number) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await voucherRedemptionApi.getHistory({
        page: pageToFetch,
        limit: DEFAULT_PAGE_SIZE,
        ...(query ? { q: query } : {}),
      });

      if (!res.ok) {
        setError(res.error.message || "Gagal memuat riwayat pencairan");
        return;
      }
      if (!res.data) {
        setError("Gagal memuat riwayat pencairan");
        return;
      }

      const mapped = mapResponse(res.data);
      setItems(mapped.items);
      setTotals(mapped.totals);
    } catch {
      setError("Terjadi kesalahan sistem");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory("", FIRST_PAGE);
  }, [fetchHistory]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const handleSearchChange = useCallback(
    (value: string) => {
      setSearch(value);
      setPage(FIRST_PAGE);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => fetchHistory(value, FIRST_PAGE), SEARCH_DEBOUNCE_MS);
    },
    [fetchHistory],
  );

  const handlePageChange = useCallback(
    (nextPage: number) => {
      setPage(nextPage);
      fetchHistory(search, nextPage);
    },
    [fetchHistory, search],
  );

  const refetch = useCallback(() => fetchHistory(search, page), [fetchHistory, search, page]);

  return {
    items,
    totals,
    isLoading,
    error,
    search,
    page,
    pageSize: DEFAULT_PAGE_SIZE,
    totalPages,
    handleSearchChange,
    handlePageChange,
    refetch,
  };
}
