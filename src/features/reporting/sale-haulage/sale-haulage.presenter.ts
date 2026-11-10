"use client";

import { useState, useEffect, useCallback, useContext } from "react";
import { saleHaulageApi } from "./sale-haulage.api";
import type { SaleHaulageRow, SaleHaulageTotals } from "./sale-haulage.api";
import type { QuantityType } from "./components/quantity-type-select";
import { ToastContext } from "@/components/toast";
import { downloadBlob } from "@/lib/excel-helpers";
import {
  getDefaultDateRange,
  calculateDaysBetween,
  MAX_DATE_RANGE_DAYS,
} from "@/features/reporting/components/date-range-utils";
import { getReportErrorMessage } from "@/features/reporting/reporting-errors";

export type SaleHaulagePresenterReturn = {
  data: SaleHaulageRow[];
  totals: SaleHaulageTotals | null;
  visibleColumns: string[];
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

export function useSaleHaulagePresenter(): SaleHaulagePresenterReturn {
  const defaultDates = getDefaultDateRange();

  const [dateFrom, setDateFrom] = useState<string>(() => defaultDates.dateFrom);
  const [dateTo, setDateTo] = useState<string>(() => defaultDates.dateTo);

  const [customerIds, setCustomerIds] = useState<string[]>([]);
  const [originIds, setOriginIds] = useState<string[]>([]);
  const [destinationIds, setDestinationIds] = useState<string[]>([]);
  const [vehicleCategoryIds, setVehicleCategoryIds] = useState<string[]>([]);
  const [quantityType, setQuantityType] = useState<QuantityType>("all");

  const [page, setPage] = useState(1);
  const limit = 10;

  const [data, setData] = useState<SaleHaulageRow[]>([]);
  const [totals, setTotals] = useState<SaleHaulageTotals | null>(null);
  const [visibleColumns, setVisibleColumns] = useState<string[]>([]);
  const [totalCount, setTotalCount] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  const toast = useContext(ToastContext);

  const fetchReport = useCallback(async () => {
    if (!dateFrom || !dateTo) {
      return;
    }

    const safeDateFrom = dateFrom.trim();
    const safeDateTo = dateTo.trim();

    if (safeDateTo < safeDateFrom) {
      toast?.error("Tanggal akhir tidak boleh lebih awal dari tanggal awal");
      return;
    }
    const diffDays = calculateDaysBetween(safeDateFrom, safeDateTo);
    if (diffDays > MAX_DATE_RANGE_DAYS) {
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
      setVisibleColumns(result.data.visible_columns);
      setTotalCount(result.data.meta.total);
    } else {
      toast?.error(getReportErrorMessage(result.error, "Gagal memuat laporan"));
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
    if (!dateFrom || !dateTo) {
      toast?.error("Pilih rentang tanggal terlebih dahulu");
      return;
    }

    const safeDateFrom = dateFrom.trim();
    const safeDateTo = dateTo.trim();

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
      toast?.error(getReportErrorMessage(result.error, "Gagal mengekspor laporan"));
    }
  };

  const hasActiveFilters =
    customerIds.length > 0 ||
    originIds.length > 0 ||
    destinationIds.length > 0 ||
    vehicleCategoryIds.length > 0 ||
    quantityType !== "all";

  const resetDependentFilters = (): void => {
    setCustomerIds([]);
    setOriginIds([]);
    setDestinationIds([]);
    setVehicleCategoryIds([]);
    setQuantityType("all");
    setPage(1);
  };

  return {
    data,
    totals,
    visibleColumns,
    isLoading,
    isExporting,
    page,
    limit,
    totalCount,
    setPage,
    dateFrom,
    setDateFrom: (d: string) => {
      setDateFrom(d);
      resetDependentFilters();
    },
    dateTo,
    setDateTo: (d: string) => {
      setDateTo(d);
      resetDependentFilters();
    },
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
