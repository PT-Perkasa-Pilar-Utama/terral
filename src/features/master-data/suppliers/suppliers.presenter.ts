"use client";

import { useState, useEffect, useCallback, useContext } from "react";
import { suppliersApi } from "./suppliers.api";
import { ToastContext } from "@/components/toast";
import { downloadBlob, validateExcelFile, formatImportValidationError } from "@/lib/excel-helpers";
import type { Supplier, SupplierCreate } from "@/modules/master-data/master-data.schema";
import { useMasterDataError } from "@/hooks/use-master-data-error";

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
  refetch: () => void;
};

export function useSuppliersPresenter(): SuppliersPresenterReturn {
  const [data, setData] = useState<Supplier[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [deletingSupplier, setDeletingSupplier] = useState<Supplier | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    const result = await suppliersApi.getSuppliersRaw(page, limit, debouncedQuery);

    if (result.ok) {
      setData(result.data.items);
      setTotalCount(result.data.meta.total);
    } else {
      toast?.error(result.error?.message || "Gagal memuat daftar pemasok");
    }
    setIsLoading(false);
  }, [page, limit, debouncedQuery, toast]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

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
    const result = await suppliersApi.downloadTemplate();
    if (result.ok) {
      downloadBlob(result.data, "Template Pemasok.xlsx");
    } else {
      toast?.error("Gagal mengunduh template");
    }
  };

  const handleImport = async (file: File) => {
    const validation = validateExcelFile(file);
    if (!validation.ok) {
      toast?.error(validation.message);
      return;
    }

    setIsSubmitting(true);
    const result = await suppliersApi.importFile(file);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Data Pemasok baru berhasil ditambahkan");
      fetchList();
    } else {
      if (result.error.code === "VALIDATION_ERROR") {
        if (
          result.error.message.toLowerCase().includes("kosong") ||
          result.error.message.toLowerCase().includes("tidak valid")
        ) {
          toast?.error("File gagal tersimpan. File Import Kosong atau Tidak Valid");
        } else {
          toast?.error(`File gagal tersimpan. ${result.error.message}`);
        }
      } else if (result.error.code === "INVALID_IMPORT_DATA") {
        const message = formatImportValidationError(result.error.details, {
          name: "Nama Pemasok",
          inisial: "Inisial Pemasok",
          categoryId: "Kategori Pemasok",
        });
        toast?.error(message);
      } else if (
        result.error.code === "INVALID_FILE_FORMAT" ||
        result.error.code === "FILE_TOO_LARGE"
      ) {
        toast?.error(`File gagal tersimpan: ${result.error.message}`);
      } else {
        const message = result.error.message || "File gagal tersimpan. Terjadi kesalahan sistem.";
        toast?.error(message);
      }
    }
  };

  const handleExport = async () => {
    const result = await suppliersApi.exportData();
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
    handleCreate,
    handleUpdate,
    handleDelete,
    handleDownloadTemplate,
    handleImport,
    handleExport,
    categories,
    refetch: fetchList,
  };
}
