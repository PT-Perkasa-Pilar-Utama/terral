"use client";

import { useState, useEffect, useCallback, useContext } from "react";
import { suppliersApi } from "./suppliers.api";
import { ToastContext } from "@/components/toast";
import { downloadBlob, validateExcelFile, formatImportValidationError } from "@/lib/excel-helpers";
import type { Supplier, SupplierCreate } from "@/modules/master-data/master-data.schema";
import { useMasterDataError } from "@/hooks/use-master-data-error";
import { useBulkSelection } from "@/hooks/use-bulk-selection";
import type { BulkSelection } from "@/hooks/use-bulk-selection";
import { useTableSort } from "@/hooks/use-table-sort";
import type { TableSort } from "@/hooks/use-table-sort";
import { useNotifications } from "@/contexts/notification-context";
import { notifyImportError } from "@/lib/notification-helpers";

export type SuppliersPresenterReturn = {
  data: Supplier[];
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
  editingSupplier: Supplier | null;
  setEditingSupplier: (supplier: Supplier | null) => void;

  deletingSupplier: Supplier | null;
  setDeletingSupplier: (supplier: Supplier | null) => void;

  isSubmitting: boolean;
  isImporting?: boolean;
  isExporting?: boolean;
  isDownloading?: boolean;
  handleCreate: (
    data: SupplierCreate,
  ) => Promise<{ error?: { code: string; message: string } } | true>;
  handleUpdate: (
    data: SupplierCreate,
  ) => Promise<{ error?: { code: string; message: string } } | true>;
  handleDelete: () => Promise<boolean>;

  handleDownloadTemplate: () => Promise<void>;
  handleImport: (file: File) => Promise<void>;
  handleExport: () => Promise<void>;

  categories: { id: string; name: string }[];
  bulk: BulkSelection;
  sort: TableSort;
  refetch: () => void;
};

export function useSuppliersPresenter(): SuppliersPresenterReturn {
  const [data, setData] = useState<Supplier[]>([]);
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
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [deletingSupplier, setDeletingSupplier] = useState<Supplier | null>(null);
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
    const result = await suppliersApi.getSuppliersRaw(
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
      toast?.error(result.error?.message || "Gagal memuat daftar pemasok");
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
    bulkDelete: suppliersApi.bulkDelete,
    refetch: fetchList,
    itemLabel: "pemasok",
  });

  // Fetch categories silently if the endpoint becomes available later
  useEffect(() => {
    async function loadCategories() {
      const res = await suppliersApi.getCategories();
      if (res.ok && res.data.length > 0) {
        setCategories(res.data);
      }
    }
    void loadCategories();
  }, []);

  const handleError = useMasterDataError();

  const handleCreate = async (
    payload: SupplierCreate,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    setIsSubmitting(true);
    const result = await suppliersApi.createSupplier(payload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Pemasok baru berhasil ditambahkan");
      setModalMode(null);
      fetchList();
      return true;
    }

    return handleError(result.error, "Gagal menambahkan pemasok", {
      DUPLICATE_SUPPLIER_INITIAL: "Inisial Pemasok sudah tersimpan",
      DUPLICATE_SUPPLIER_NAME: "Nama Pemasok sudah tersimpan",
      DUPLICATE_SUPPLIER_CODE: "Kode Pemasok sudah digunakan",
    });
  };

  const handleUpdate = async (
    payload: SupplierCreate,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    if (!editingSupplier) return true;

    setIsSubmitting(true);
    const result = await suppliersApi.updateSupplier(editingSupplier.id, payload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Data pemasok berhasil diperbaharui");
      setModalMode(null);
      setEditingSupplier(null);
      fetchList();
      return true;
    }

    return handleError(result.error, "Gagal memperbarui data pemasok", {
      DUPLICATE_SUPPLIER_INITIAL: "Inisial Pemasok sudah tersimpan",
      DUPLICATE_SUPPLIER_NAME: "Nama Pemasok sudah tersimpan",
      DUPLICATE_SUPPLIER_CODE: "Kode Pemasok sudah digunakan",
    });
  };

  const handleDelete = async (): Promise<boolean> => {
    if (!deletingSupplier) return false;
    setIsSubmitting(true);
    const result = await suppliersApi.deleteSupplier(deletingSupplier.id);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Data pemasok berhasil dihapus");
      setDeletingSupplier(null);
      fetchList();
      return true;
    }

    const message = result.error.message || "Gagal menghapus pemasok";
    toast?.error(message);
    return false;
  };

  const handleDownloadTemplate = async () => {
    setIsDownloading(true);
    const result = await suppliersApi.downloadTemplate();
    setIsDownloading(false);
    if (result.ok) {
      downloadBlob(result.data, "Template Pemasok.xlsx");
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
    const result = await suppliersApi.importFile(file);
    setIsImporting(false);

    if (result.ok) {
      toast?.success("Data Pemasok baru berhasil ditambahkan");
      fetchList();
    } else {
      if (result.error.code === "VALIDATION_ERROR") {
        toast?.error(`File gagal tersimpan. ${result.error.message}`, 10000);
      } else if (result.error.code === "INVALID_IMPORT_DATA") {
        notifyImportError(addNotification, "Pemasok", result.error.details);
        const message = formatImportValidationError(result.error.details, {
          name: "Nama Pemasok",
          inisial: "Inisial Pemasok",
          categoryId: "Kategori Pemasok",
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
    const result = await suppliersApi.exportData();
    setIsExporting(false);
    if (result.ok) {
      downloadBlob(result.data, "Data Pemasok.xlsx");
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
    editingSupplier,
    setEditingSupplier,
    deletingSupplier,
    setDeletingSupplier,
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
    refetch: fetchList,
  };
}
