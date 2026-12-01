"use client";

import { useState, useEffect, useCallback, useContext } from "react";
import { locationsApi } from "./locations.api";
import { ToastContext } from "@/components/toast";
import { downloadBlob, validateExcelFile, formatImportValidationError } from "@/lib/excel-helpers";
import type { Location, LocationCreate } from "@/modules/master-data/master-data.schema";
import { useMasterDataError } from "@/hooks/use-master-data-error";
import { useBulkSelection } from "@/hooks/use-bulk-selection";
import type { BulkSelection } from "@/hooks/use-bulk-selection";
import { useTableSort } from "@/hooks/use-table-sort";
import type { TableSort } from "@/hooks/use-table-sort";
import { useNotifications } from "@/contexts/notification-context";
import { notifyImportError } from "@/lib/notification-helpers";

export type LocationsPresenterReturn = {
  data: Location[];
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
  editingLocation: Location | null;
  setEditingLocation: (location: Location | null) => void;

  deletingLocation: Location | null;
  setDeletingLocation: (location: Location | null) => void;

  isSubmitting: boolean;
  isImporting?: boolean;
  isExporting?: boolean;
  isDownloading?: boolean;
  handleCreate: (
    data: LocationCreate,
  ) => Promise<{ error?: { code: string; message: string } } | true>;
  handleUpdate: (
    data: LocationCreate,
  ) => Promise<{ error?: { code: string; message: string } } | true>;
  handleDelete: () => Promise<boolean>;

  handleDownloadTemplate: () => Promise<void>;
  handleImport: (file: File) => Promise<void>;
  handleExport: () => Promise<void>;

  bulk: BulkSelection;
  sort: TableSort;
  refetch: () => void;
};

export function useLocationsPresenter(): LocationsPresenterReturn {
  const [data, setData] = useState<Location[]>([]);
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
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [deletingLocation, setDeletingLocation] = useState<Location | null>(null);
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
    const result = await locationsApi.getLocationsRaw(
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
      toast?.error(result.error?.message || "Gagal memuat daftar lokasi");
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
    bulkDelete: locationsApi.bulkDelete,
    refetch: fetchList,
    itemLabel: "lokasi",
  });

  const handleError = useMasterDataError();

  const handleCreate = async (
    payload: LocationCreate,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    setIsSubmitting(true);
    const result = await locationsApi.createLocation(payload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Lokasi baru berhasil ditambahkan");
      setModalMode(null);
      await fetchList();
      return true;
    }

    return handleError(result.error, "Gagal menambahkan lokasi", {
      DUPLICATE_LOCATION_CODE: "Lokasi sudah pernah ditambahkan",
      DUPLICATE_LOCATION_NAME: "Lokasi sudah pernah ditambahkan",
      CONFLICT: "Lokasi sudah pernah ditambahkan",
    });
  };

  const handleUpdate = async (
    payload: LocationCreate,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    if (!editingLocation) return true;

    setIsSubmitting(true);
    const result = await locationsApi.updateLocation(editingLocation.id, payload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Lokasi berhasil diperbaharui");
      setModalMode(null);
      setEditingLocation(null);
      await fetchList();
      return true;
    }

    return handleError(result.error, "Gagal memperbarui data lokasi", {
      DUPLICATE_LOCATION_CODE: "Lokasi sudah pernah ditambahkan",
      DUPLICATE_LOCATION_NAME: "Lokasi sudah pernah ditambahkan",
      CONFLICT: "Lokasi sudah pernah ditambahkan",
    });
  };

  const handleDelete = async (): Promise<boolean> => {
    if (!deletingLocation) return false;
    setIsSubmitting(true);
    const result = await locationsApi.deleteLocation(deletingLocation.id);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Lokasi berhasil dihapus");
      setDeletingLocation(null);
      await fetchList();
      return true;
    }

    const message = result.error.message || "Gagal menghapus lokasi";
    toast?.error(message);
    return false;
  };

  const handleDownloadTemplate = async (): Promise<void> => {
    setIsDownloading(true);
    const result = await locationsApi.downloadTemplate();
    setIsDownloading(false);
    if (result.ok) {
      downloadBlob(result.data, "Template Data Lokasi.xlsx");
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
    const result = await locationsApi.importFile(file);
    setIsImporting(false);

    if (result.ok) {
      toast?.success("Lokasi baru berhasil ditambahkan");
      await fetchList();
    } else {
      if (result.error.code === "VALIDATION_ERROR") {
        toast?.error(`File gagal tersimpan. ${result.error.message}`, 10000);
      } else if (result.error.code === "INVALID_IMPORT_DATA") {
        notifyImportError(addNotification, "Lokasi", result.error.details);
        const message = formatImportValidationError(result.error.details, {
          code: "Kode Lokasi",
          name: "Lokasi Asal dan Tujuan",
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

  const handleExport = async (): Promise<void> => {
    setIsExporting(true);
    const result = await locationsApi.exportData();
    setIsExporting(false);
    if (result.ok) {
      downloadBlob(result.data, "data-lokasi.xlsx");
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
    editingLocation,
    setEditingLocation,
    deletingLocation,
    setDeletingLocation,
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
