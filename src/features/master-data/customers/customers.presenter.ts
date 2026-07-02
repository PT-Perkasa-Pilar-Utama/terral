"use client";

import { useState, useEffect, useCallback, useContext } from "react";
import { customersApi } from "./customers.api";
import { ToastContext } from "@/components/toast";
import type { Customer, CustomerCreate } from "@/modules/master-data/master-data.schema";
import { useMasterDataError } from "@/hooks/use-master-data-error";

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
  refetch: () => void;
};

export function useCustomersPresenter(): CustomersPresenterReturn {
  const [data, setData] = useState<Customer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [deletingCustomer, setDeletingCustomer] = useState<Customer | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [categories, setCategories] = useState<{ id: string; name: string }[]>([
    { id: "Perusahaan", name: "Perusahaan" },
    { id: "Perseorangan", name: "Perseorangan" },
  ]);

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
    const result = await customersApi.getCustomersRaw(page, limit, debouncedQuery);

    if (result.ok) {
      setData(result.data.items);
      setTotalCount(result.data.meta.total);
    } else {
      toast?.error(result.error?.message || "Gagal memuat daftar pelanggan");
    }
    setIsLoading(false);
  }, [page, limit, debouncedQuery, toast]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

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
    const result = await customersApi.downloadTemplate();
    if (result.ok) {
      const url = window.URL.createObjectURL(result.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = "template-pelanggan.xlsx";
      a.click();
      window.URL.revokeObjectURL(url);
    } else {
      toast?.error("Gagal mengunduh template");
    }
  };

  const handleImport = async (file: File) => {
    // Frontend validation: file size must not exceed 5 MB
    const allowed = [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
    ];
    const allowedExts = [".xlsx", ".xls"];
    const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();

    if (!allowed.includes(file.type) && !allowedExts.includes(ext)) {
      toast?.error("File harus memiliki format Excel");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast?.error("File Maksimal memiliki ukuran 5 MB");
      return;
    }

    setIsSubmitting(true);
    const result = await customersApi.importFile(file);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Pelanggan baru berhasil ditambahkan");
      fetchList();
    } else {
      if (result.error.code === "VALIDATION_ERROR") {
        toast?.error(`File gagal tersimpan. ${result.error.message}`);
      } else if (result.error.code === "INVALID_IMPORT_DATA") {
        const rawDetails: unknown = result.error.details;
        const details = Array.isArray(rawDetails)
          ? rawDetails.filter(
              (d): d is { row?: number; message: string } =>
                typeof d === "object" &&
                d !== null &&
                "message" in d &&
                typeof (d as { message: unknown }).message === "string",
            )
          : [];

        const duplicates = details.filter(
          (d) =>
            d.message.toLowerCase().includes("terduplikasi") ||
            d.message.toLowerCase().includes("sudah tersimpan") ||
            d.message.toLowerCase().includes("sudah ada di sistem"),
        );
        const others = details.filter(
          (d) =>
            !d.message.toLowerCase().includes("terduplikasi") &&
            !d.message.toLowerCase().includes("sudah tersimpan") &&
            !d.message.toLowerCase().includes("sudah ada di sistem"),
        );

        const messages: string[] = [];
        if (duplicates.length > 0) {
          const rows = duplicates.map((d) => `Baris ${d.row ?? "N/A"}`).join(", ");
          messages.push(`Terdapat ${duplicates.length} data duplikat. Data duplikat di ${rows}.`);
        }
        if (others.length > 0) {
          const otherMsg = others.map((d) => `Baris ${d.row ?? "N/A"}: ${d.message}`).join("\n");
          messages.push(`Terdapat kesalahan format pada baris tertentu:\n${otherMsg}`);
        }
        toast?.error(`File gagal tersimpan. ${messages.join("\n\n") || "Format file tidak valid"}`);
      } else if (result.error.code === "DUPLICATE_IMPORT_DATA") {
        const rawDetails: unknown = result.error.details;
        const details = Array.isArray(rawDetails)
          ? rawDetails.filter(
              (d): d is { row: number } =>
                typeof d === "object" &&
                d !== null &&
                "row" in d &&
                typeof (d as { row: unknown }).row === "number",
            )
          : [];
        const count = details.length;
        const rows = details.map((d) => `baris ${d.row}`).join(", ") || "-";
        toast?.error(
          `File gagal tersimpan. Terdapat ${count} data duplikat. Data duplikat di ${rows}.`,
        );
      } else {
        const message = result.error.message || "File gagal tersimpan. Terjadi kesalahan.";
        toast?.error(message);
      }
    }
  };

  const handleExport = async () => {
    const result = await customersApi.exportData();
    if (result.ok) {
      const url = window.URL.createObjectURL(result.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = "data-pelanggan.xlsx";
      a.click();
      window.URL.revokeObjectURL(url);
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
