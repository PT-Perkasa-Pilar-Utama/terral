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

function formatDateInput(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function usePurchaseMaterialPresenter(): PurchaseMaterialPresenterReturn {
  const today = new Date();
  const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const [dateFrom, setDateFrom] = useState<string>(() => formatDateInput(firstDayOfMonth));
  const [dateTo, setDateTo] = useState<string>(() => formatDateInput(today));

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
    const safeDateFrom = dateFrom.trim() || formatDateInput(new Date());
    const safeDateTo = dateTo.trim() || formatDateInput(new Date());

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
      setOriginIds([]);
      setDestinationIds([]);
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
