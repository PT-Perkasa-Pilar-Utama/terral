"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { voucherRedemptionApi } from '../voucher-redemption.api';
import type { VoucherHistoryResponseData } from '../voucher-redemption.api';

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

// Maps 1:1 to the GET /documents/voucher-redemptions contract in
// api-specs/04-documents.md.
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
  handleSearchChange: (value: string) => void;
  refetch: () => void;
} {
  const [items, setItems] = useState<VoucherRedemptionRow[]>([]);
  const [totals, setTotals] = useState<VoucherHistoryTotals>(EMPTY_TOTALS);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchHistory = useCallback(async (query: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await voucherRedemptionApi.getHistory({
        page: 1,
        limit: 20,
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
    fetchHistory("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearchChange = useCallback(
    (value: string) => {
      setSearch(value);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => fetchHistory(value), 400);
    },
    [fetchHistory],
  );

  const refetch = useCallback(() => fetchHistory(search), [fetchHistory, search]);

  return { items, totals, isLoading, error, search, handleSearchChange, refetch };
}
