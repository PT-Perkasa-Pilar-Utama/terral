"use client";

import { useState, useEffect, useCallback, useContext } from "react";
import { materialsApi } from "./materials.api";
import { ToastContext } from "@/components/toast";
import { downloadBlob, validateExcelFile, formatImportValidationError } from "@/lib/excel-helpers";
import type { Material, MaterialCreate } from "@/modules/master-data/master-data.schema";
import { useMasterDataError } from "@/hooks/use-master-data-error";
import { useBulkSelection } from "@/hooks/use-bulk-selection";
import type { BulkSelection } from "@/hooks/use-bulk-selection";
import { useTableSort } from "@/hooks/use-table-sort";
import type { TableSort } from "@/hooks/use-table-sort";
import { useColumnSearch } from "@/hooks/use-column-search";
import type { ColumnSearch } from "@/hooks/use-column-search";
import { MATERIAL_SEARCH_COLUMNS } from "./materials-impl/search-columns";
import { useNotifications } from "@/contexts/notification-context";
import { notifyImportError } from "@/lib/notification-helpers";

export type MaterialsPresenterReturn = {
  data: Material[];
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
  editingMaterial: Material | null;
  setEditingMaterial: (material: Material | null) => void;

  deletingMaterial: Material | null;
  setDeletingMaterial: (material: Material | null) => void;

  isSubmitting: boolean;
  isImporting?: boolean;
  isExporting?: boolean;
  isDownloading?: boolean;
  handleCreate: (
    data: MaterialCreate,
  ) => Promise<{ error?: { code: string; message: string } } | true>;
  handleUpdate: (
    data: MaterialCreate,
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

export function useMaterialsPresenter(): MaterialsPresenterReturn {
  const [data, setData] = useState<Material[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const { addNotification } = useNotifications();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const resetPage = useCallback(() => setPage(1), []);
  const sort = useTableSort(resetPage);
  const columnSearch = useColumnSearch(MATERIAL_SEARCH_COLUMNS, resetPage);
  const searchColumns = columnSearch.selected;

  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null);
  const [deletingMaterial, setDeletingMaterial] = useState<Material | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);

  const toast = useContext(ToastContext);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchList = useCallback(async () => {
    setIsLoading(true);
    const result = await materialsApi.getMaterialsRaw(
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
      toast?.error(result.error?.message || "Gagal memuat daftar barang dan jasa");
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
    bulkDelete: materialsApi.bulkDelete,
    refetch: fetchList,
    itemLabel: "barang dan jasa",
  });

  useEffect(() => {
    async function loadCategories() {
      const res = await materialsApi.getCategories();
      if (res.ok && res.data.length > 0) {
        setCategories(res.data);
      }
    }
    void loadCategories();
  }, []);

  const handleError = useMasterDataError();

  const handleCreate = async (
    payload: MaterialCreate,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    setIsSubmitting(true);
    const formattedPayload = { ...payload, code: payload.code.toUpperCase() };
    const result = await materialsApi.createMaterial(formattedPayload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Barang dan Jasa baru berhasil ditambahkan");
      setModalMode(null);
      await fetchList();
      return true;
    }

    return handleError(result.error, "Gagal menambahkan barang/jasa", {
      DUPLICATE_MATERIAL_CODE: "Kode ID Barang sudah tersimpan",
      DUPLICATE_MATERIAL_NAME: "Nama Barang dan Jasa sudah tersimpan",
    });
  };

  const handleUpdate = async (
    payload: MaterialCreate,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    if (!editingMaterial) return true;

    setIsSubmitting(true);
    const formattedPayload = { ...payload, code: payload.code.toUpperCase() };
    const result = await materialsApi.updateMaterial(editingMaterial.id, formattedPayload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Barang dan Jasa berhasil diperbaharui");
      setModalMode(null);
      setEditingMaterial(null);
      await fetchList();
      return true;
    }

    return handleError(result.error, "Gagal memperbarui data barang/jasa", {
      DUPLICATE_MATERIAL_CODE: "Kode ID Barang sudah tersimpan",
      DUPLICATE_MATERIAL_NAME: "Nama Barang dan Jasa sudah tersimpan",
    });
  };

  const handleDelete = async (): Promise<boolean> => {
    if (!deletingMaterial) return false;
    setIsSubmitting(true);
    const result = await materialsApi.deleteMaterial(deletingMaterial.id);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Barang dan Jasa berhasil dihapus");
      setDeletingMaterial(null);
      await fetchList();
      return true;
    }

    const message = result.error.message || "Gagal menghapus barang/jasa";
    toast?.error(message);
    return false;
  };

  const handleDownloadTemplate = async (): Promise<void> => {
    setIsDownloading(true);
    const result = await materialsApi.downloadTemplate();
    setIsDownloading(false);
    if (result.ok) {
      downloadBlob(result.data, "Template Barang dan Jasa.xlsx");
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
    const result = await materialsApi.importFile(file);
    setIsImporting(false);

    if (result.ok) {
      toast?.success("Barang dan Jasa baru berhasil ditambahkan");
      await fetchList();
    } else {
      if (result.error.code === "VALIDATION_ERROR") {
        toast?.error(`File gagal tersimpan. ${result.error.message}`, 10000);
      } else if (result.error.code === "INVALID_IMPORT_DATA") {
        notifyImportError(addNotification, "Barang dan Jasa", result.error.details);
        const message = formatImportValidationError(result.error.details, {
          code: "Kode",
          name: "Nama Barang/Jasa",
          categoryId: "Kategori",
          defaultUnit: "Satuan Standar",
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
    const result = await materialsApi.exportData();
    setIsExporting(false);
    if (result.ok) {
      downloadBlob(result.data, "data-barang-jasa.xlsx");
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
    editingMaterial,
    setEditingMaterial,
    deletingMaterial,
    setDeletingMaterial,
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
