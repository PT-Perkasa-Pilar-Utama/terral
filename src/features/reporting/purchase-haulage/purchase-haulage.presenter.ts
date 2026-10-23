"use client";

import { useState, useEffect, useCallback, useContext } from "react";
import { purchaseHaulageApi } from "./purchase-haulage.api";
import type { PurchaseHaulageRow, PurchaseHaulageTotals } from "./purchase-haulage.api";
import { ToastContext } from "@/components/toast";
import { downloadBlob } from "@/lib/excel-helpers";
import {
  getDefaultDateRange,
  calculateDaysBetween,
  MAX_DATE_RANGE_DAYS,
} from "@/features/reporting/components/date-range-utils";
import { getReportErrorMessage } from "@/features/reporting/reporting-errors";

export type PurchaseHaulagePresenterReturn = {
  data: PurchaseHaulageRow[];
  totals: PurchaseHaulageTotals | null;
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
  supplierIds: string[];
  setSupplierIds: (ids: string[]) => void;
  originIds: string[];
  setOriginIds: (ids: string[]) => void;
  destinationIds: string[];
  setDestinationIds: (ids: string[]) => void;
  vehicleCategoryIds: string[];
  setVehicleCategoryIds: (ids: string[]) => void;
  handleExport: () => Promise<void>;
  hasActiveFilters: boolean;
};

export function usePurchaseHaulagePresenter(): PurchaseHaulagePresenterReturn {
  const defaultDates = getDefaultDateRange();

  const [dateFrom, setDateFrom] = useState<string>(() => defaultDates.dateFrom);
  const [dateTo, setDateTo] = useState<string>(() => defaultDates.dateTo);

  const [supplierIds, setSupplierIds] = useState<string[]>([]);
  const [originIds, setOriginIds] = useState<string[]>([]);
  const [destinationIds, setDestinationIds] = useState<string[]>([]);
  const [vehicleCategoryIds, setVehicleCategoryIds] = useState<string[]>([]);

  const [page, setPage] = useState(1);
  const [limit] = useState(10);

  const [data, setData] = useState<PurchaseHaulageRow[]>([]);
  const [totals, setTotals] = useState<PurchaseHaulageTotals | null>(null);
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
    const result = await purchaseHaulageApi.getReport({
      date_from: safeDateFrom,
      date_to: safeDateTo,
      ...(supplierIds.length > 0 ? { supplier_id: supplierIds } : {}),
      ...(originIds.length > 0 ? { origin_id: originIds } : {}),
      ...(destinationIds.length > 0 ? { destination_id: destinationIds } : {}),
      ...(vehicleCategoryIds.length > 0 ? { vehicle_category_id: vehicleCategoryIds } : {}),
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
  }, [dateFrom, dateTo, supplierIds, originIds, destinationIds, vehicleCategoryIds, page, toast]);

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
    const result = await purchaseHaulageApi.exportReport({
      date_from: safeDateFrom,
      date_to: safeDateTo,
      ...(supplierIds.length > 0 ? { supplier_id: supplierIds } : {}),
      ...(originIds.length > 0 ? { origin_id: originIds } : {}),
      ...(destinationIds.length > 0 ? { destination_id: destinationIds } : {}),
      ...(vehicleCategoryIds.length > 0 ? { vehicle_category_id: vehicleCategoryIds } : {}),
    });
    setIsExporting(false);

    if (result.ok) {
      const now = new Date();
      const timestamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}_${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}`;
      downloadBlob(result.data, `Rekapitulasi_Pembelian_Jasa_Angkut_${timestamp}.xlsx`);
    } else {
      toast?.error(getReportErrorMessage(result.error, "Gagal mengekspor laporan"));
    }
  };

  const resetDependentFilters = (): void => {
    setSupplierIds([]);
    setOriginIds([]);
    setDestinationIds([]);
    setVehicleCategoryIds([]);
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
    setDateFrom: (date: string) => {
      setDateFrom(date);
      resetDependentFilters();
    },
    dateTo,
    setDateTo: (date: string) => {
      setDateTo(date);
      resetDependentFilters();
    },
    supplierIds,
    setSupplierIds: (ids: string[]) => {
      setSupplierIds(ids);
      setOriginIds([]);
      setDestinationIds([]);
      setVehicleCategoryIds([]);
      setPage(1);
    },
    originIds,
    setOriginIds: (ids: string[]) => {
      setOriginIds(ids);
      setDestinationIds([]);
      setVehicleCategoryIds([]);
      setPage(1);
    },
    destinationIds,
    setDestinationIds: (ids: string[]) => {
      setDestinationIds(ids);
      setVehicleCategoryIds([]);
      setPage(1);
    },
    vehicleCategoryIds,
    setVehicleCategoryIds: (ids: string[]) => {
      setVehicleCategoryIds(ids);
      setPage(1);
    },
    handleExport,
    hasActiveFilters:
      supplierIds.length > 0 ||
      originIds.length > 0 ||
      destinationIds.length > 0 ||
      vehicleCategoryIds.length > 0,
  };
}
