"use client";

import { useState, useEffect, useCallback, useContext } from "react";
import { customersApi } from "./customers.api";
import { ToastContext } from "@/components/toast";
import { downloadBlob, validateExcelFile, formatImportValidationError } from "@/lib/excel-helpers";
import type { Customer, CustomerCreate } from "@/modules/master-data/master-data.schema";
import { useMasterDataError } from "@/hooks/use-master-data-error";
import { useBulkSelection } from "@/hooks/use-bulk-selection";
import type { BulkSelection } from "@/hooks/use-bulk-selection";
import { useTableSort } from "@/hooks/use-table-sort";
import type { TableSort } from "@/hooks/use-table-sort";
import { useNotifications } from "@/contexts/notification-context";
import { notifyImportError } from "@/lib/notification-helpers";

export type CustomersPresenterReturn = {
  data: Customer[];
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
  editingCustomer: Customer | null;
  setEditingCustomer: (customer: Customer | null) => void;

  deletingCustomer: Customer | null;
  setDeletingCustomer: (customer: Customer | null) => void;

  isSubmitting: boolean;
  isImporting?: boolean;
  isExporting?: boolean;
  isDownloading?: boolean;
  handleCreate: (
    data: CustomerCreate,
  ) => Promise<{ error?: { code: string; message: string } } | true>;
  handleUpdate: (
    data: CustomerCreate,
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

export function useCustomersPresenter(): CustomersPresenterReturn {
  const [data, setData] = useState<Customer[]>([]);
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
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [deletingCustomer, setDeletingCustomer] = useState<Customer | null>(null);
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
    const result = await customersApi.getCustomersRaw(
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
      toast?.error(result.error?.message || "Gagal memuat daftar pelanggan");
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
    bulkDelete: customersApi.bulkDelete,
    refetch: fetchList,
    itemLabel: "pelanggan",
  });

  // Fetch categories silently if the endpoint becomes available later
  useEffect(() => {
    async function loadCategories() {
      const res = await customersApi.getCategories();
      if (res.ok && res.data.length > 0) {
        setCategories(res.data);
      }
    }
    void loadCategories();
  }, []);

  const handleError = useMasterDataError();

  const handleCreate = async (
    payload: CustomerCreate,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    setIsSubmitting(true);
    const result = await customersApi.createCustomer(payload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Pelanggan baru berhasil ditambahkan");
      setModalMode(null);
      fetchList();
      return true;
    }

    return handleError(result.error, "Gagal menambahkan pelanggan", {
      DUPLICATE_CUSTOMER_INITIAL: "Inisial Pelanggan sudah pernah ditambahkan",
      DUPLICATE_CUSTOMER_NAME: "Pelanggan sudah pernah ditambahkan",
      DUPLICATE_CUSTOMER_CODE: "Kode Pelanggan sudah digunakan",
    });
  };

  const handleUpdate = async (
    payload: CustomerCreate,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    if (!editingCustomer) return true;

    setIsSubmitting(true);
    const result = await customersApi.updateCustomer(editingCustomer.id, payload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Data Pelanggan berhasil diperbaharui");
      setModalMode(null);
      setEditingCustomer(null);
      fetchList();
      return true;
    }

    return handleError(result.error, "Gagal memperbarui data pelanggan", {
      DUPLICATE_CUSTOMER_INITIAL: "Inisial Pelanggan sudah pernah ditambahkan",
      DUPLICATE_CUSTOMER_NAME: "Pelanggan sudah pernah ditambahkan",
      DUPLICATE_CUSTOMER_CODE: "Kode Pelanggan sudah digunakan",
    });
  };

  const handleDelete = async (): Promise<boolean> => {
    if (!deletingCustomer) return false;
    setIsSubmitting(true);
    const result = await customersApi.deleteCustomer(deletingCustomer.id);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Pelanggan berhasil dihapus");
      setDeletingCustomer(null);
      fetchList();
      return true;
    }

    const message = result.error.message || "Gagal menghapus pelanggan";
    toast?.error(message);
    return false;
  };

  const handleDownloadTemplate = async () => {
    setIsDownloading(true);
    const result = await customersApi.downloadTemplate();
    setIsDownloading(false);
    if (result.ok) {
      downloadBlob(result.data, "template-pelanggan.xlsx");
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
    const result = await customersApi.importFile(file);
    setIsImporting(false);

    if (result.ok) {
      toast?.success("Pelanggan baru berhasil ditambahkan");
      fetchList();
    } else {
      if (result.error.code === "VALIDATION_ERROR") {
        toast?.error(`File gagal tersimpan. ${result.error.message}`, 10000);
      } else if (result.error.code === "INVALID_IMPORT_DATA") {
        notifyImportError(addNotification, "Pelanggan", result.error.details);
        const message = formatImportValidationError(result.error.details, {
          name: "Nama Pelanggan",
          inisial: "Inisial",
          categoryId: "Kategori",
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
    const result = await customersApi.exportData();
    setIsExporting(false);
    if (result.ok) {
      downloadBlob(result.data, "data-pelanggan.xlsx");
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
    editingCustomer,
    setEditingCustomer,
    deletingCustomer,
    setDeletingCustomer,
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
