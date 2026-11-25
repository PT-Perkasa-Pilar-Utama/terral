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

export type VoucherHistoryDateField = "redeemed_at" | "issued_at";

export type VoucherHistoryTotals = {
  totalRedemptionsCount: number;
  totalRedeemedAmount: number;
};

const EMPTY_TOTALS: VoucherHistoryTotals = {
  totalRedemptionsCount: 0,
  totalRedeemedAmount: 0,
};

const DEFAULT_PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 400;
const FIRST_PAGE = 1;
const DEFAULT_DAYS_RANGE = 30;

function toDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDefaultDateFrom(): string {
  const date = new Date();
  date.setDate(date.getDate() - DEFAULT_DAYS_RANGE);
  return toDateString(date);
}

function getToday(): string {
  return toDateString(new Date());
}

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
  dateFrom: string;
  dateTo: string;
  dateField: VoucherHistoryDateField;
  page: number;
  pageSize: number;
  totalPages: number;
  handleSearchChange: (value: string) => void;
  handleDateFromChange: (value: string) => void;
  handleDateToChange: (value: string) => void;
  handleDateFieldChange: (value: string) => void;
  handlePageChange: (page: number) => void;
  handleLimitChange: (limit: number) => void;
  refetch: () => void;
} {
  const [items, setItems] = useState<VoucherRedemptionRow[]>([]);
  const [totals, setTotals] = useState<VoucherHistoryTotals>(EMPTY_TOTALS);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState(getDefaultDateFrom);
  const [dateTo, setDateTo] = useState(getToday);
  const [dateField, setDateField] = useState<VoucherHistoryDateField>("redeemed_at");
  const [page, setPage] = useState(FIRST_PAGE);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const totalPages = Math.max(1, Math.ceil(totals.totalRedemptionsCount / pageSize));

  const fetchHistory = useCallback(
    async (
      query: string,
      pageToFetch: number,
      limitToUse: number,
      from: string,
      to: string,
      field: VoucherHistoryDateField,
    ) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await voucherRedemptionApi.getHistory({
          page: pageToFetch,
          limit: limitToUse,
          date_from: from,
          date_to: to,
          date_field: field,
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
    },
    [],
  );

  useEffect(() => {
    fetchHistory("", FIRST_PAGE, DEFAULT_PAGE_SIZE, dateFrom, dateTo, dateField);
    // Only run on mount — dateFrom/dateTo changes are handled by their own handlers
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchHistory]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  useEffect(() => {
    const handleRedeemed = () => {
      setPage(FIRST_PAGE);
      fetchHistory(search, FIRST_PAGE, pageSize, dateFrom, dateTo, dateField);
    };
    window.addEventListener("voucher-redeemed", handleRedeemed);
    return () => {
      window.removeEventListener("voucher-redeemed", handleRedeemed);
    };
  }, [fetchHistory, search, pageSize, dateFrom, dateTo, dateField]);

  const handleSearchChange = useCallback(
    (value: string) => {
      setSearch(value);
      setPage(FIRST_PAGE);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(
        () => fetchHistory(value, FIRST_PAGE, pageSize, dateFrom, dateTo, dateField),
        SEARCH_DEBOUNCE_MS,
      );
    },
    [fetchHistory, pageSize, dateFrom, dateTo, dateField],
  );

  const handleDateFromChange = useCallback(
    (value: string) => {
      setDateFrom(value);
      setPage(FIRST_PAGE);
      fetchHistory(search, FIRST_PAGE, pageSize, value, dateTo, dateField);
    },
    [fetchHistory, search, pageSize, dateTo, dateField],
  );

  const handleDateToChange = useCallback(
    (value: string) => {
      setDateTo(value);
      setPage(FIRST_PAGE);
      fetchHistory(search, FIRST_PAGE, pageSize, dateFrom, value, dateField);
    },
    [fetchHistory, search, pageSize, dateFrom, dateField],
  );

  const handleDateFieldChange = useCallback(
    (value: string) => {
      const next = value === "issued_at" ? "issued_at" : "redeemed_at";
      setDateField(next);
      setPage(FIRST_PAGE);
      fetchHistory(search, FIRST_PAGE, pageSize, dateFrom, dateTo, next);
    },
    [fetchHistory, search, pageSize, dateFrom, dateTo],
  );

  const handlePageChange = useCallback(
    (nextPage: number) => {
      setPage(nextPage);
      fetchHistory(search, nextPage, pageSize, dateFrom, dateTo, dateField);
    },
    [fetchHistory, search, pageSize, dateFrom, dateTo, dateField],
  );

  const handleLimitChange = useCallback(
    (nextLimit: number) => {
      setPageSize(nextLimit);
      setPage(FIRST_PAGE);
      fetchHistory(search, FIRST_PAGE, nextLimit, dateFrom, dateTo, dateField);
    },
    [fetchHistory, search, dateFrom, dateTo, dateField],
  );

  const refetch = useCallback(
    () => fetchHistory(search, page, pageSize, dateFrom, dateTo, dateField),
    [fetchHistory, search, page, pageSize, dateFrom, dateTo, dateField],
  );

  return {
    items,
    totals,
    isLoading,
    error,
    search,
    dateFrom,
    dateTo,
    dateField,
    page,
    pageSize,
    totalPages,
    handleSearchChange,
    handleDateFromChange,
    handleDateToChange,
    handleDateFieldChange,
    handlePageChange,
    handleLimitChange,
    refetch,
  };
}
