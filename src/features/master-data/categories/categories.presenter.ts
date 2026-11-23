"use client";

import { useState, useEffect, useCallback, useContext } from "react";
import { categoriesApi } from "./categories.api";
import { ToastContext } from "@/components/toast";
import { downloadBlob, validateExcelFile, formatImportValidationError } from "@/lib/excel-helpers";
import type { Category, CategoryCreate } from "@/modules/master-data/master-data.schema";
import { useMasterDataError } from "@/hooks/use-master-data-error";
import { useBulkSelection } from "@/hooks/use-bulk-selection";
import type { BulkSelection } from "@/hooks/use-bulk-selection";
import { CATEGORY_TYPE_LABELS } from "@terral/shared";
import { useNotifications } from "@/contexts/notification-context";
import { notifyImportError } from "@/lib/notification-helpers";

export type CategoriesPresenterReturn = {
  data: Category[];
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
  editingCategory: Category | null;
  setEditingCategory: (category: Category | null) => void;

  deletingCategory: Category | null;
  setDeletingCategory: (category: Category | null) => void;

  isSubmitting: boolean;
  isImporting?: boolean;
  isExporting?: boolean;
  isDownloading?: boolean;
  handleCreate: (
    data: CategoryCreate,
  ) => Promise<{ error?: { code: string; message: string } } | true>;
  handleUpdate: (
    data: CategoryCreate,
  ) => Promise<{ error?: { code: string; message: string } } | true>;
  handleDelete: () => Promise<boolean>;

  handleDownloadTemplate: () => Promise<void>;
  handleImport: (file: File) => Promise<void>;
  handleExport: () => Promise<void>;

  bulk: BulkSelection;
  refetch: () => void;
};

export function useCategoriesPresenter(): CategoriesPresenterReturn {
  const [data, setData] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const { addNotification } = useNotifications();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);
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
    const result = await categoriesApi.list();

    if (result.ok) {
      let filteredData = result.data.data;

      if (debouncedQuery) {
        const queryLower = debouncedQuery.toLowerCase();
        filteredData = filteredData.filter(
          (c) =>
            c.name.toLowerCase().includes(queryLower) ||
            (CATEGORY_TYPE_LABELS[c.type] &&
              CATEGORY_TYPE_LABELS[c.type].toLowerCase().includes(queryLower)),
        );
      }

      const total = filteredData.length;
      const startIndex = (page - 1) * limit;
      const paginatedData = filteredData.slice(startIndex, startIndex + limit);

      setData(paginatedData);
      setTotalCount(total);
    } else {
      toast?.error(result.error?.message || "Gagal memuat daftar kategori");
    }
    setIsLoading(false);
  }, [page, limit, debouncedQuery, toast]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const bulk = useBulkSelection({
    rows: data,
    page,
    setPage,
    resetKey: `${page}|${limit}|${debouncedQuery}`,
    bulkDelete: categoriesApi.bulkDelete,
    refetch: fetchList,
    itemLabel: "kategori",
  });

  const handleError = useMasterDataError();

  const handleCreate = async (
    payload: CategoryCreate,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    setIsSubmitting(true);
    const result = await categoriesApi.create(payload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Kategori baru berhasil ditambahkan");
      setModalMode(null);
      fetchList();
      return true;
    }

    return handleError(result.error, "Gagal menambahkan kategori", {
      DUPLICATE_CATEGORY_NAME: "Kategori sudah tersedia",
    });
  };

  const handleUpdate = async (
    payload: CategoryCreate,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    if (!editingCategory) return true;

    setIsSubmitting(true);
    const result = await categoriesApi.update(editingCategory.id, payload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Kategori berhasil diperbaharui");
      setModalMode(null);
      setEditingCategory(null);
      fetchList();
      return true;
    }

    return handleError(result.error, "Gagal memperbarui data kategori", {
      DUPLICATE_CATEGORY_NAME: "Kategori sudah tersedia",
    });
  };

  const handleDelete = async (): Promise<boolean> => {
    if (!deletingCategory) return false;
    setIsSubmitting(true);
    const result = await categoriesApi.delete(deletingCategory.id);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Kategori berhasil dihapus");
      setDeletingCategory(null);
      fetchList();
      return true;
    }

    const message = result.error.message || "Gagal menghapus kategori";
    toast?.error(message);
    return false;
  };

  const handleDownloadTemplate = async () => {
    setIsDownloading(true);
    const result = await categoriesApi.downloadTemplate();
    setIsDownloading(false);
    if (result.ok) {
      downloadBlob(result.data, "Template Kategori.xlsx");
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
    const result = await categoriesApi.import(file);
    setIsImporting(false);

    if (result.ok) {
      toast?.success("Kategori baru berhasil ditambahkan");
      fetchList();
    } else {
      if (result.error.code === "VALIDATION_ERROR") {
        toast?.error(`File gagal tersimpan. ${result.error.message}`, 10000);
      } else if (result.error.code === "INVALID_IMPORT_DATA") {
        notifyImportError(addNotification, "Kategori", result.error.details);
        const message = formatImportValidationError(result.error.details, {
          name: "Nama Kategori",
          type: "Jenis Kategori",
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
    const result = await categoriesApi.export();
    setIsExporting(false);
    if (result.ok) {
      downloadBlob(result.data, "Kategori.xlsx");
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
    editingCategory,
    setEditingCategory,
    deletingCategory,
    setDeletingCategory,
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
    refetch: fetchList,
  };
}
