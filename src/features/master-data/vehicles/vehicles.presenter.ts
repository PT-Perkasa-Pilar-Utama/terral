"use client";

import { useState, useEffect, useCallback, useContext } from "react";
import { vehiclesApi } from "./vehicles.api";
import { ToastContext } from "@/components/toast";
import { downloadBlob, validateExcelFile, formatImportValidationError } from "@/lib/excel-helpers";
import type { Vehicle, VehicleCreate } from "@/modules/master-data/master-data.schema";
import { useMasterDataError } from "@/hooks/use-master-data-error";
import { useBulkSelection } from "@/hooks/use-bulk-selection";
import type { BulkSelection } from "@/hooks/use-bulk-selection";
import { useTableSort } from "@/hooks/use-table-sort";
import type { TableSort } from "@/hooks/use-table-sort";
import { useColumnSearch } from "@/hooks/use-column-search";
import type { ColumnSearch } from "@/hooks/use-column-search";
import { VEHICLE_SEARCH_COLUMNS } from "./vehicles-impl/search-columns";
import { useNotifications } from "@/contexts/notification-context";
import { notifyImportError } from "@/lib/notification-helpers";

export type VehiclesPresenterReturn = {
  data: Vehicle[];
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
  editingVehicle: Vehicle | null;
  setEditingVehicle: (vehicle: Vehicle | null) => void;

  deletingVehicle: Vehicle | null;
  setDeletingVehicle: (vehicle: Vehicle | null) => void;

  isSubmitting: boolean;
  isImporting?: boolean;
  isExporting?: boolean;
  isDownloading?: boolean;
  handleCreate: (
    data: VehicleCreate,
  ) => Promise<{ error?: { code: string; message: string } } | true>;
  handleUpdate: (
    data: VehicleCreate,
  ) => Promise<{ error?: { code: string; message: string } } | true>;
  handleDelete: () => Promise<boolean>;

  handleDownloadTemplate: () => Promise<void>;
  handleImport: (file: File) => Promise<void>;
  handleExport: () => Promise<void>;

  categories: { id: string; name: string }[];
  bulk: BulkSelection;
  sort: TableSort;
  columnSearch: ColumnSearch;
  refetch: () => void;
};

export function useVehiclesPresenter(): VehiclesPresenterReturn {
  const [data, setData] = useState<Vehicle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const { addNotification } = useNotifications();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const resetPage = useCallback(() => setPage(1), []);
  const sort = useTableSort(resetPage);
  const columnSearch = useColumnSearch(VEHICLE_SEARCH_COLUMNS, resetPage);
  const searchColumns = columnSearch.selected;

  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [deletingVehicle, setDeletingVehicle] = useState<Vehicle | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);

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
    const result = await vehiclesApi.getVehiclesRaw(
      page,
      limit,
      debouncedQuery,
      sort.sortColumn ?? undefined,
      sort.sortDirection,
      searchColumns,
    );

    if (result.ok) {
      setData(result.data.items);
      setTotalCount(result.data.meta.total);
    } else {
      toast?.error(result.error?.message || "Gagal memuat daftar kendaraan");
    }
    setIsLoading(false);
  }, [page, limit, debouncedQuery, sort.sortColumn, sort.sortDirection, searchColumns, toast]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const bulk = useBulkSelection({
    rows: data,
    page,
    setPage,
    resetKey: `${page}|${limit}|${debouncedQuery}|${sort.sortColumn}|${sort.sortDirection}|${columnSearch.key}`,
    bulkDelete: vehiclesApi.bulkDelete,
    refetch: fetchList,
    itemLabel: "kendaraan",
  });

  // Fetch categories silently if the endpoint becomes available later
  useEffect(() => {
    async function loadCategories() {
      const res = await vehiclesApi.getCategories();
      if (res.ok && res.data.length > 0) {
        setCategories(res.data);
      }
    }
    void loadCategories();
  }, []);

  const handleError = useMasterDataError();

  const handleCreate = async (
    payload: VehicleCreate,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    setIsSubmitting(true);
    const result = await vehiclesApi.createVehicle(payload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Kendaraan baru berhasil ditambahkan");
      setModalMode(null);
      fetchList();
      return true;
    }

    return handleError(result.error, "Gagal menambahkan kendaraan", {
      DUPLICATE_VEHICLE_PLATE: "Nopol Kendaraan sudah tersimpan",
      MISSING_SUPPLIER: "Pemasok harus dipilih untuk kendaraan eksternal",
    });
  };

  const handleUpdate = async (
    payload: VehicleCreate,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    if (!editingVehicle) return true;

    setIsSubmitting(true);
    const result = await vehiclesApi.updateVehicle(editingVehicle.id, payload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Data Kendaraan berhasil diperbaharui");
      setModalMode(null);
      setEditingVehicle(null);
      fetchList();
      return true;
    }

    return handleError(result.error, "Gagal memperbarui data kendaraan", {
      DUPLICATE_VEHICLE_PLATE: "Nopol Kendaraan sudah tersimpan",
      MISSING_SUPPLIER: "Pemasok harus dipilih untuk kendaraan eksternal",
    });
  };

  const handleDelete = async (): Promise<boolean> => {
    if (!deletingVehicle) return false;
    setIsSubmitting(true);
    const result = await vehiclesApi.deleteVehicle(deletingVehicle.id);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Kendaraan berhasil dihapus");
      setDeletingVehicle(null);
      fetchList();
      return true;
    }

    const message = result.error.message || "Gagal menghapus kendaraan";
    toast?.error(message);
    return false;
  };

  const handleDownloadTemplate = async () => {
    setIsDownloading(true);
    const result = await vehiclesApi.downloadTemplate();
    setIsDownloading(false);
    if (result.ok) {
      downloadBlob(result.data, "Template Kendaraan.xlsx");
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
    const result = await vehiclesApi.importFile(file);
    setIsImporting(false);

    if (result.ok) {
      toast?.success("Data Kendaraan baru berhasil ditambahkan");
      fetchList();
    } else {
      if (result.error.code === "VALIDATION_ERROR") {
        toast?.error(`File gagal tersimpan. ${result.error.message}`, 10000);
      } else if (result.error.code === "INVALID_IMPORT_DATA") {
        notifyImportError(addNotification, "Kendaraan", result.error.details);
        const message = formatImportValidationError(result.error.details, {
          plate_number: "Nomor Plat",
          vehicle_type: "Kategori Kendaraan",
          vehicle_category: "Jenis Kendaraan",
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
    const result = await vehiclesApi.exportData();
    setIsExporting(false);
    if (result.ok) {
      downloadBlob(result.data, "Data Kendaraan.xlsx");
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
    editingVehicle,
    setEditingVehicle,
    deletingVehicle,
    setDeletingVehicle,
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
    categories,
    bulk,
    sort,
    columnSearch,
    refetch: fetchList,
  };
}
