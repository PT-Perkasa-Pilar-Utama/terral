"use client";

import { useState, useEffect, useCallback, useContext } from "react";
import { driversApi } from "./drivers.api";
import { ToastContext } from "@/components/toast";
import { downloadBlob, validateExcelFile, formatImportValidationError } from "@/lib/excel-helpers";
import type { Driver, DriverCreate } from "@/modules/master-data/master-data.schema";
import { useMasterDataError } from "@/hooks/use-master-data-error";
import { useBulkSelection } from "@/hooks/use-bulk-selection";
import type { BulkSelection } from "@/hooks/use-bulk-selection";
import { useTableSort } from "@/hooks/use-table-sort";
import type { TableSort } from "@/hooks/use-table-sort";
import { useNotifications } from "@/contexts/notification-context";
import { notifyImportError } from "@/lib/notification-helpers";

export type DriversPresenterReturn = {
  data: Driver[];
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
  editingDriver: Driver | null;
  setEditingDriver: (driver: Driver | null) => void;

  deletingDriver: Driver | null;
  setDeletingDriver: (driver: Driver | null) => void;

  isSubmitting: boolean;
  isImporting?: boolean;
  isExporting?: boolean;
  isDownloading?: boolean;
  handleCreate: (
    data: DriverCreate,
  ) => Promise<{ error?: { code: string; message: string } } | true>;
  handleUpdate: (
    data: DriverCreate,
  ) => Promise<{ error?: { code: string; message: string } } | true>;
  handleDelete: () => Promise<boolean>;

  handleDownloadTemplate: () => Promise<void>;
  handleImport: (file: File) => Promise<void>;
  handleExport: () => Promise<void>;

  bulk: BulkSelection;
  sort: TableSort;
  refetch: () => void;
};

export function useDriversPresenter(): DriversPresenterReturn {
  const [data, setData] = useState<Driver[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const { addNotification } = useNotifications();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const resetPage = useCallback(() => setPage(1), []);
  const sort = useTableSort(resetPage);

  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [deletingDriver, setDeletingDriver] = useState<Driver | null>(null);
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
    const result = await driversApi.getDriversRaw(
      page,
      limit,
      debouncedQuery,
      sort.sortColumn ?? undefined,
      sort.sortDirection,
    );

    if (result.ok) {
      setData(result.data.items);
      setTotalCount(result.data.meta.total);
    } else {
      toast?.error(result.error?.message || "Gagal memuat daftar sopir");
    }
    setIsLoading(false);
  }, [page, limit, debouncedQuery, sort.sortColumn, sort.sortDirection, toast]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const bulk = useBulkSelection({
    rows: data,
    page,
    setPage,
    resetKey: `${page}|${limit}|${debouncedQuery}|${sort.sortColumn}|${sort.sortDirection}`,
    bulkDelete: driversApi.bulkDelete,
    refetch: fetchList,
    itemLabel: "sopir",
  });

  const handleError = useMasterDataError();

  const handleCreate = async (
    payload: DriverCreate,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    setIsSubmitting(true);
    const result = await driversApi.createDriver(payload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Sopir baru berhasil ditambahkan");
      setModalMode(null);
      fetchList();
      return true;
    }

    return handleError(result.error, "Gagal menambahkan sopir", {
      DUPLICATE_DRIVER_CODE: "Data sopir sudah tersimpan",
      DUPLICATE_DRIVER_NAME: "Data sopir sudah tersimpan",
    });
  };

  const handleUpdate = async (
    payload: DriverCreate,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    if (!editingDriver) return true;

    setIsSubmitting(true);
    const result = await driversApi.updateDriver(editingDriver.id, payload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Data sopir berhasil diperbaharui");
      setModalMode(null);
      setEditingDriver(null);
      fetchList();
      return true;
    }

    return handleError(result.error, "Gagal memperbarui data sopir", {
      DUPLICATE_DRIVER_CODE: "Data sopir sudah tersimpan",
      DUPLICATE_DRIVER_NAME: "Data sopir sudah tersimpan",
    });
  };

  const handleDelete = async (): Promise<boolean> => {
    if (!deletingDriver) return false;
    setIsSubmitting(true);
    const result = await driversApi.deleteDriver(deletingDriver.id);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Data sopir berhasil dihapus");
      setDeletingDriver(null);
      fetchList();
      return true;
    }

    const message = result.error.message || "Gagal menghapus sopir";
    toast?.error(message);
    return false;
  };

  const handleDownloadTemplate = async () => {
    setIsDownloading(true);
    const result = await driversApi.downloadTemplate();
    setIsDownloading(false);
    if (result.ok) {
      downloadBlob(result.data, "Template Sopir.xlsx");
    } else {
      toast?.error("Gagal mengunduh template");
    }
  };

  const handleImport = async (file: File) => {
    const validation = validateExcelFile(file);
    if (!validation.ok) {
      toast?.error(validation.message, 10000);
      return;
    }

    setIsImporting(true);
    const result = await driversApi.importFile(file);
    setIsImporting(false);

    if (result.ok) {
      toast?.success("Data Sopir baru berhasil ditambahkan");
      fetchList();
    } else {
      if (result.error.code === "VALIDATION_ERROR") {
        toast?.error(`File gagal tersimpan. ${result.error.message}`, 10000);
      } else if (result.error.code === "INVALID_IMPORT_DATA") {
        notifyImportError(addNotification, "Sopir", result.error.details);
        const message = formatImportValidationError(result.error.details, {
          code: "Kode ID Sopir",
          name: "Nama Sopir",
        });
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

  const handleExport = async () => {
    setIsExporting(true);
    const result = await driversApi.exportData();
    setIsExporting(false);
    if (result.ok) {
      downloadBlob(result.data, "Data Sopir.xlsx");
    } else {
      toast?.error("Gagal mengekspor data");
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
    editingDriver,
    setEditingDriver,
    deletingDriver,
    setDeletingDriver,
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
    sort,
    refetch: fetchList,
  };
}
