"use client";

import { useState, useEffect, useCallback, useContext } from "react";
import { saleHaulageApi } from "./sale-haulage.api";
import type { SaleHaulageRow, SaleHaulageTotals } from "./sale-haulage.api";
import type { QuantityType } from "./components/quantity-type-select";
import { ToastContext } from "@/components/toast";
import { downloadBlob } from "@/lib/excel-helpers";

export type SaleHaulagePresenterReturn = {
  data: SaleHaulageRow[];
  totals: SaleHaulageTotals | null;
  isLoading: boolean;
  isExporting: boolean;
  page: number;
  limit: number;
  totalCount: number;
  setPage: (page: number) => void;
  dateFrom: string;
  setDateFrom: (date: string) => void;
  dateTo: string;
  setDateTo: (date: string) => void;
  maxDateTo: string;
  customerIds: string[];
  setCustomerIds: (ids: string[]) => void;
  originIds: string[];
  setOriginIds: (ids: string[]) => void;
  destinationIds: string[];
  setDestinationIds: (ids: string[]) => void;
  vehicleCategoryIds: string[];
  setVehicleCategoryIds: (ids: string[]) => void;
  quantityType: QuantityType;
  setQuantityType: (type: QuantityType) => void;
  handleExport: () => Promise<void>;
  hasActiveFilters: boolean;
};

function formatDateInput(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function useSaleHaulagePresenter(): SaleHaulagePresenterReturn {
  const today = new Date();
  const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const [dateFrom, setDateFrom] = useState<string>(() => formatDateInput(firstDayOfMonth));
  const [dateTo, setDateTo] = useState<string>(() => formatDateInput(today));

  const [customerIds, setCustomerIds] = useState<string[]>([]);
  const [originIds, setOriginIds] = useState<string[]>([]);
  const [destinationIds, setDestinationIds] = useState<string[]>([]);
  const [vehicleCategoryIds, setVehicleCategoryIds] = useState<string[]>([]);
  const [quantityType, setQuantityType] = useState<QuantityType>("all");

  const [page, setPage] = useState(1);
  const limit = 10;

  const [data, setData] = useState<SaleHaulageRow[]>([]);
  const [totals, setTotals] = useState<SaleHaulageTotals | null>(null);
  const [totalCount, setTotalCount] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  const toast = useContext(ToastContext);

  const maxDateTo = (() => {
    if (!dateFrom) return "";
    const start = new Date(dateFrom);
    if (isNaN(start.getTime())) return "";
    const maxDate = new Date(start);
    maxDate.setDate(maxDate.getDate() + 62);
    return formatDateInput(maxDate);
  })();

  const fetchReport = useCallback(async () => {
    const safeDateFrom = dateFrom.trim() || formatDateInput(new Date());
    const safeDateTo = dateTo.trim() || formatDateInput(new Date());

    const start = new Date(safeDateFrom);
    const end = new Date(safeDateTo);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (end < start) {
      toast?.error("Tanggal akhir tidak boleh lebih awal dari tanggal awal");
      return;
    }
    if (diffDays > 62) {
      toast?.error("Rentang tanggal maksimal adalah 62 hari");
      return;
    }

    setIsLoading(true);
    const result = await saleHaulageApi.getReport({
      date_from: safeDateFrom,
      date_to: safeDateTo,
      ...(customerIds.length > 0 ? { customer_id: customerIds } : {}),
      ...(originIds.length > 0 ? { origin_id: originIds } : {}),
      ...(destinationIds.length > 0 ? { destination_id: destinationIds } : {}),
      ...(vehicleCategoryIds.length > 0 ? { vehicle_category_id: vehicleCategoryIds } : {}),
      ...(quantityType !== "all" ? { quantity_type: quantityType } : {}),
      page,
    });

    if (result.ok) {
      setData(result.data.data);
      setTotals(result.data.totals);
      setTotalCount(result.data.meta.total);
    } else {
      toast?.error(result.error.message || "Gagal memuat laporan");
    }
    setIsLoading(false);
  }, [
    dateFrom,
    dateTo,
    customerIds,
    originIds,
    destinationIds,
    vehicleCategoryIds,
    quantityType,
    page,
    toast,
  ]);

  useEffect(() => {
    void fetchReport();
  }, [fetchReport]);

  const handleExport = async (): Promise<void> => {
    const safeDateFrom = dateFrom.trim() || formatDateInput(new Date());
    const safeDateTo = dateTo.trim() || formatDateInput(new Date());

    setIsExporting(true);
    const result = await saleHaulageApi.exportReport({
      date_from: safeDateFrom,
      date_to: safeDateTo,
      ...(customerIds.length > 0 ? { customer_id: customerIds } : {}),
      ...(originIds.length > 0 ? { origin_id: originIds } : {}),
      ...(destinationIds.length > 0 ? { destination_id: destinationIds } : {}),
      ...(vehicleCategoryIds.length > 0 ? { vehicle_category_id: vehicleCategoryIds } : {}),
      ...(quantityType !== "all" ? { quantity_type: quantityType } : {}),
    });
    setIsExporting(false);

    if (result.ok) {
      const now = new Date();
      const timestamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}_${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}`;
      downloadBlob(result.data, `Rekapitulasi_Penjualan_Jasa_Angkut_${timestamp}.xlsx`);
    } else {
      toast?.error("Gagal mengekspor laporan");
    }
  };

  const hasActiveFilters =
    customerIds.length > 0 ||
    originIds.length > 0 ||
    destinationIds.length > 0 ||
    vehicleCategoryIds.length > 0 ||
    quantityType !== "all";

  return {
    data,
    totals,
    isLoading,
    isExporting,
    page,
    limit,
    totalCount,
    setPage,
    dateFrom,
    setDateFrom: (d: string) => {
      setDateFrom(d);
      setPage(1);
    },
    dateTo,
    setDateTo: (d: string) => {
      setDateTo(d);
      setPage(1);
    },
    maxDateTo,
    customerIds,
    setCustomerIds: (ids: string[]) => {
      setCustomerIds(ids);
      setOriginIds([]);
      setDestinationIds([]);
      setVehicleCategoryIds([]);
      setQuantityType("all");
      setPage(1);
    },
    originIds,
    setOriginIds: (ids: string[]) => {
      setOriginIds(ids);
      setDestinationIds([]);
      setVehicleCategoryIds([]);
      setQuantityType("all");
      setPage(1);
    },
    destinationIds,
    setDestinationIds: (ids: string[]) => {
      setDestinationIds(ids);
      setVehicleCategoryIds([]);
      setQuantityType("all");
      setPage(1);
    },
    vehicleCategoryIds,
    setVehicleCategoryIds: (ids: string[]) => {
      setVehicleCategoryIds(ids);
      setQuantityType("all");
      setPage(1);
    },
    quantityType,
    setQuantityType: (type: QuantityType) => {
      setQuantityType(type);
      setPage(1);
    },
    handleExport,
    hasActiveFilters,
  };
}
