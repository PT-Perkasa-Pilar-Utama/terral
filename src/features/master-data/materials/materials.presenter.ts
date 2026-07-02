"use client";

import { useState, useEffect, useCallback, useContext } from "react";
import { materialsApi } from "./materials.api";
import { ToastContext } from "@/components/toast";
import { downloadBlob, validateExcelFile } from "./materials.helpers";
import type { Material, MaterialCreate } from "@/modules/master-data/master-data.schema";
import { useMasterDataError } from "@/hooks/use-master-data-error";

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
  refetch: () => void;
};

export function useMaterialsPresenter(): MaterialsPresenterReturn {
  const [data, setData] = useState<Material[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null);
  const [deletingMaterial, setDeletingMaterial] = useState<Material | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    const result = await materialsApi.getMaterialsRaw(page, limit, debouncedQuery);

    if (result.ok) {
      setData(result.data.items);
      setTotalCount(result.data.meta.total);
    } else {
      toast?.error(result.error?.message || "Gagal memuat daftar barang dan jasa");
    }
    setIsLoading(false);
  }, [page, limit, debouncedQuery, toast]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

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
    const result = await materialsApi.downloadTemplate();
    if (result.ok) {
      downloadBlob(result.data, "Template Barang dan Jasa.xlsx");
    } else {
      toast?.error(result.error?.message || "Gagal mengunduh template");
    }
  };

  const handleImport = async (file: File): Promise<void> => {
    const validation = validateExcelFile(file);
    if (!validation.ok) {
      toast?.error(validation.message);
      return;
    }

    setIsSubmitting(true);
    const result = await materialsApi.importFile(file);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Barang dan Jasa baru berhasil ditambahkan");
      await fetchList();
    } else {
      if (result.error.code === "VALIDATION_ERROR") {
        toast?.error(`File gagal tersimpan. ${result.error.message}`);
      } else if (result.error.code === "INVALID_IMPORT_DATA") {
        const rawDetails: unknown = result.error.details;
        const details = Array.isArray(rawDetails)
          ? rawDetails.filter(
              (d): d is { row?: number; key?: string; message: string } =>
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
            d.message.toLowerCase().includes("sudah ada di sistem") ||
            d.message.toLowerCase().includes("terdaftar"),
        );
        const others = details.filter(
          (d) =>
            !d.message.toLowerCase().includes("terduplikasi") &&
            !d.message.toLowerCase().includes("sudah tersimpan") &&
            !d.message.toLowerCase().includes("sudah ada di sistem") &&
            !d.message.toLowerCase().includes("terdaftar"),
        );

        const messages: string[] = [];
        if (duplicates.length > 0) {
          const rows = duplicates
            .map((d) => {
              let col = "";
              if (d.key === "code") col = " (Kode)";
              else if (d.key === "name" || d.key === "Nama Barang/Jasa")
                col = " (Nama Barang/Jasa)";
              else if (d.key === "categoryId" || d.key === "Kategori") col = " (Kategori)";
              else if (d.key === "defaultUnit" || d.key === "Satuan Standar")
                col = " (Satuan Standar)";
              return `Baris ${d.row ?? "N/A"}${col}`;
            })
            .join(", ");
          messages.push(`Terdapat ${duplicates.length} data duplikat. Data duplikat di ${rows}.`);
        }
        if (others.length > 0) {
          const otherMsg = others.map((d) => `Baris ${d.row ?? "N/A"}: ${d.message}`).join("\n");
          messages.push(`Terdapat kesalahan format pada baris tertentu:\n${otherMsg}`);
        }
        toast?.error(`File gagal tersimpan. ${messages.join("\n\n") || "Format file tidak valid"}`);
      } else if (
        result.error.code === "INVALID_FILE_FORMAT" ||
        result.error.code === "FILE_TOO_LARGE"
      ) {
        toast?.error(`File tidak valid: ${result.error.message}`);
      } else {
        const message = result.error.message || "File gagal tersimpan. Terjadi kesalahan sistem.";
        toast?.error(message);
      }
    }
  };

  const handleExport = async (): Promise<void> => {
    const result = await materialsApi.exportData();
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
