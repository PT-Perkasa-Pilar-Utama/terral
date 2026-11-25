"use client";

import { useState, useEffect, useCallback, useContext } from "react";
import { travelAllowanceRatesApi } from "./travel-allowance-rates.api";
import { ToastContext } from "@/components/toast";
import { downloadBlob, validateExcelFile, formatImportValidationError } from "@/lib/excel-helpers";
import type {
  TravelAllowanceRate,
  TravelAllowanceRateCreate,
} from "@/modules/master-data/master-data.schema";
import { useMasterDataError } from "@/hooks/use-master-data-error";
import { useBulkSelection } from "@/hooks/use-bulk-selection";
import type { BulkSelection } from "@/hooks/use-bulk-selection";
import { useColumnSearch } from "@/hooks/use-column-search";
import type { ColumnSearch } from "@/hooks/use-column-search";
import { TRAVEL_ALLOWANCE_RATE_SEARCH_COLUMNS } from "./travel-allowance-rates-impl/search-columns";
import { useNotifications } from "@/contexts/notification-context";
import { notifyImportError } from "@/lib/notification-helpers";

export type TravelAllowanceRatesPresenterReturn = {
  data: TravelAllowanceRate[];
  isLoading: boolean;
  page: number;
  limit: number;
  totalCount: number;
  setPage: (page: number) => void;
  setLimit: (limit: number) => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;

  modalMode: "create" | "edit" | null;
  setModalMode: (mode: "create" | "edit" | null) => void;
  editingRate: TravelAllowanceRate | null;
  setEditingRate: (rate: TravelAllowanceRate | null) => void;

  deletingRate: TravelAllowanceRate | null;
  setDeletingRate: (rate: TravelAllowanceRate | null) => void;

  isSubmitting: boolean;
  isImporting?: boolean;
  isExporting?: boolean;
  isDownloading?: boolean;
  handleCreate: (
    data: TravelAllowanceRateCreate,
  ) => Promise<{ error?: { code: string; message: string } } | true>;
  handleUpdate: (
    data: TravelAllowanceRateCreate,
  ) => Promise<{ error?: { code: string; message: string } } | true>;
  handleDelete: () => Promise<boolean>;

  handleDownloadTemplate: () => Promise<void>;
  handleImport: (file: File) => Promise<void>;
  handleExport: () => Promise<void>;

  bulk: BulkSelection;
  columnSearch: ColumnSearch;
  refetch: () => void;
};

export function useTravelAllowanceRatesPresenter(): TravelAllowanceRatesPresenterReturn {
  const [data, setData] = useState<TravelAllowanceRate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const { addNotification } = useNotifications();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const resetPage = useCallback(() => setPage(1), []);
  const columnSearch = useColumnSearch(TRAVEL_ALLOWANCE_RATE_SEARCH_COLUMNS, resetPage);
  const searchColumns = columnSearch.selected;

  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingRate, setEditingRate] = useState<TravelAllowanceRate | null>(null);
  const [deletingRate, setDeletingRate] = useState<TravelAllowanceRate | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const toast = useContext(ToastContext);

  // Search debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch list
  const fetchList = useCallback(async () => {
    setIsLoading(true);
    const result = await travelAllowanceRatesApi.getTravelAllowanceRatesRaw(
      page,
      limit,
      debouncedQuery,
      searchColumns,
    );

    if (result.ok) {
      setData(result.data.items);
      setTotalCount(result.data.meta.total);
    } else {
      toast?.error(result.error?.message || "Gagal memuat daftar uang jalan");
    }
    setIsLoading(false);
  }, [page, limit, debouncedQuery, searchColumns, toast]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const bulk = useBulkSelection({
    rows: data,
    page,
    setPage,
    resetKey: `${page}|${limit}|${debouncedQuery}|${columnSearch.key}`,
    bulkDelete: travelAllowanceRatesApi.bulkDelete,
    refetch: fetchList,
    itemLabel: "data uang jalan",
  });

  const handleError = useMasterDataError();

  const handleCreate = async (
    payload: TravelAllowanceRateCreate,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    setIsSubmitting(true);
    const result = await travelAllowanceRatesApi.createTravelAllowanceRate(payload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Uang Jalan berhasil ditambahkan");
      setModalMode(null);
      await fetchList();
      return true;
    }

    return handleError(result.error, "Gagal menambahkan uang jalan", {
      DUPLICATE_TRAVEL_ALLOWANCE_RULE: "Aturan Uang Jalan sudah tersimpan",
      CONFLICT: "Aturan Uang Jalan sudah tersimpan",
    });
  };

  const handleUpdate = async (
    payload: TravelAllowanceRateCreate,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    if (!editingRate) return true;

    setIsSubmitting(true);
    const result = await travelAllowanceRatesApi.updateTravelAllowanceRate(editingRate.id, payload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Uang Jalan berhasil diperbaharui");
      setModalMode(null);
      setEditingRate(null);
      await fetchList();
      return true;
    }

    return handleError(result.error, "Gagal memperbarui uang jalan", {
      DUPLICATE_TRAVEL_ALLOWANCE_RULE: "Aturan Uang Jalan sudah tersimpan",
      CONFLICT: "Aturan Uang Jalan sudah tersimpan",
    });
  };

  const handleDelete = async (): Promise<boolean> => {
    if (!deletingRate) return false;
    setIsSubmitting(true);
    const result = await travelAllowanceRatesApi.deleteTravelAllowanceRate(deletingRate.id);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Aturan Uang Jalan berhasil dihapus");
      setDeletingRate(null);
      await fetchList();
      return true;
    }

    const message = result.error.message || "Gagal menghapus uang jalan";
    toast?.error(message);
    return false;
  };

  const handleDownloadTemplate = async (): Promise<void> => {
    setIsDownloading(true);
    const result = await travelAllowanceRatesApi.downloadTemplate();
    setIsDownloading(false);
    if (result.ok) {
      downloadBlob(result.data, "Template Uang Jalan.xlsx");
    } else {
      toast?.error(result.error?.message || "Gagal mengunduh template");
    }
  };

  const handleImport = async (file: File): Promise<void> => {
    const validation = validateExcelFile(file);
    if (!validation.ok) {
      toast?.error(validation.message, 10000);
      return;
    }

    setIsImporting(true);
    const result = await travelAllowanceRatesApi.importFile(file);
    setIsImporting(false);

    if (result.ok) {
      toast?.success("Aturan Uang Jalan baru berhasil ditambahkan");
      await fetchList();
    } else {
      if (result.error.code === "VALIDATION_ERROR") {
        toast?.error(`File gagal tersimpan. ${result.error.message}`, 10000);
      } else if (result.error.code === "INVALID_IMPORT_DATA") {
        notifyImportError(addNotification, "Uang Jalan", result.error.details);
        const message = formatImportValidationError(result.error.details);
        toast?.error(message, 10000);
      } else if (
        result.error.code === "INVALID_FILE_FORMAT" ||
        result.error.code === "FILE_TOO_LARGE"
      ) {
        toast?.error(`File gagal tersimpan: ${result.error.message}`, 10000);
      } else {
        const message = result.error.message || "File gagal tersimpan. Terjadi kesalahan sistem.";
        toast?.error(message, 10000);
      }
    }
  };

  const handleExport = async (): Promise<void> => {
    setIsExporting(true);
    const result = await travelAllowanceRatesApi.exportData();
    setIsExporting(false);
    if (result.ok) {
      downloadBlob(result.data, "data-uang-jalan.xlsx");
    } else {
      toast?.error(result.error?.message || "Gagal mengekspor data");
    }
  };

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
    modalMode,
    setModalMode,
    editingRate,
    setEditingRate,
    deletingRate,
    setDeletingRate,
    isSubmitting,
    isImporting,
    isExporting,
    isDownloading,
    handleCreate,
    handleUpdate,
    handleDelete,
    handleDownloadTemplate,
    handleImport,
    handleExport,
    bulk,
    columnSearch,
    refetch: fetchList,
  };
}
