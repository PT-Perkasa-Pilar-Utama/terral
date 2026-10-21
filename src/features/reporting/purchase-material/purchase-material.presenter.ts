"use client";

import { useState, useEffect, useCallback, useContext } from "react";
import { purchaseMaterialApi } from "./purchase-material.api";
import type { PurchaseMaterialRow, PurchaseMaterialTotals } from "./purchase-material.api";
import { ToastContext } from "@/components/toast";
import { downloadBlob } from "@/lib/excel-helpers";

export type PurchaseMaterialPresenterReturn = {
  data: PurchaseMaterialRow[];
  totals: PurchaseMaterialTotals | null;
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
  materialIds: string[];
  setMaterialIds: (ids: string[]) => void;
  handleExport: () => Promise<void>;
  hasActiveFilters: boolean;
};

import { getDefaultReportingDateRange, validateDateRange } from "../utils/date-helpers";

export function usePurchaseMaterialPresenter(): PurchaseMaterialPresenterReturn {
  const defaultDates = getDefaultReportingDateRange();

  const [dateFrom, setDateFrom] = useState<string>(() => defaultDates.dateFrom);
  const [dateTo, setDateTo] = useState<string>(() => defaultDates.dateTo);

  const [supplierIds, setSupplierIds] = useState<string[]>([]);
  const [originIds, setOriginIds] = useState<string[]>([]);
  const [destinationIds, setDestinationIds] = useState<string[]>([]);
  const [vehicleCategoryIds, setVehicleCategoryIds] = useState<string[]>([]);
  const [materialIds, setMaterialIds] = useState<string[]>([]);

  const [page, setPage] = useState(1);
  const [limit] = useState(10);

  const [data, setData] = useState<PurchaseMaterialRow[]>([]);
  const [totals, setTotals] = useState<PurchaseMaterialTotals | null>(null);
  const [visibleColumns, setVisibleColumns] = useState<string[]>([]);
  const [totalCount, setTotalCount] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  const toast = useContext(ToastContext);

  const fetchReport = useCallback(async () => {
    const safeDateFrom = dateFrom.trim() || defaultDates.dateFrom;
    const safeDateTo = dateTo.trim() || defaultDates.dateTo;

    const dateError = validateDateRange(safeDateFrom, safeDateTo);
    if (dateError) {
      setIsLoading(false);
      toast?.error(dateError);
      return;
    }

    setIsLoading(true);
    const result = await purchaseMaterialApi.getReport({
      date_from: safeDateFrom,
      date_to: safeDateTo,
      ...(supplierIds.length > 0 ? { supplier_id: supplierIds } : {}),
      ...(originIds.length > 0 ? { origin_id: originIds } : {}),
      ...(destinationIds.length > 0 ? { destination_id: destinationIds } : {}),
      ...(vehicleCategoryIds.length > 0 ? { vehicle_category_id: vehicleCategoryIds } : {}),
      ...(materialIds.length > 0 ? { material_id: materialIds } : {}),
      page,
    });

    if (result.ok) {
      setData(result.data.data);
      setTotals(result.data.totals);
      setVisibleColumns(result.data.visible_columns);
      setTotalCount(result.data.meta.total);
    } else {
      toast?.error(result.error.message || "Gagal memuat laporan");
    }
    setIsLoading(false);
  }, [
    dateFrom,
    dateTo,
    defaultDates.dateFrom,
    defaultDates.dateTo,
    supplierIds,
    originIds,
    destinationIds,
    vehicleCategoryIds,
    materialIds,
    page,
    toast,
  ]);

  useEffect(() => {
    void fetchReport();
  }, [fetchReport]);

  const handleExport = async (): Promise<void> => {
    const safeDateFrom = dateFrom.trim() || defaultDates.dateFrom;
    const safeDateTo = dateTo.trim() || defaultDates.dateTo;

    const dateError = validateDateRange(safeDateFrom, safeDateTo);
    if (dateError) {
      toast?.error(dateError);
      return;
    }

    setIsExporting(true);
    const result = await purchaseMaterialApi.exportReport({
      date_from: safeDateFrom,
      date_to: safeDateTo,
      ...(supplierIds.length > 0 ? { supplier_id: supplierIds } : {}),
      ...(originIds.length > 0 ? { origin_id: originIds } : {}),
      ...(destinationIds.length > 0 ? { destination_id: destinationIds } : {}),
      ...(vehicleCategoryIds.length > 0 ? { vehicle_category_id: vehicleCategoryIds } : {}),
      ...(materialIds.length > 0 ? { material_id: materialIds } : {}),
    });
    setIsExporting(false);

    if (result.ok) {
      const now = new Date();
      const timestamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}_${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}`;
      downloadBlob(result.data, `Rekapitulasi_Pembelian_Material_${timestamp}.xlsx`);
    } else {
      toast?.error("Gagal mengekspor laporan");
    }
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
    setDateFrom,
    dateTo,
    setDateTo,
    supplierIds,
    setSupplierIds: (ids: string[]) => {
      setSupplierIds(ids);
      setMaterialIds([]);
      setPage(1);
    },
    originIds,
    setOriginIds: (ids: string[]) => {
      setOriginIds(ids);
      setDestinationIds([]);
      setPage(1);
    },
    destinationIds,
    setDestinationIds: (ids: string[]) => {
      setDestinationIds(ids);
      setPage(1);
    },
    vehicleCategoryIds,
    setVehicleCategoryIds: (ids: string[]) => {
      setVehicleCategoryIds(ids);
      setPage(1);
    },
    materialIds,
    setMaterialIds: (ids: string[]) => {
      setMaterialIds(ids);
      setPage(1);
    },
    handleExport,
    hasActiveFilters:
      supplierIds.length > 0 ||
      originIds.length > 0 ||
      destinationIds.length > 0 ||
      vehicleCategoryIds.length > 0 ||
      materialIds.length > 0,
  };
}
