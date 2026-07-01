"use client";

import { useState, useEffect, useCallback, useContext } from "react";
import { materialsApi } from "./materials.api";
import { ToastContext } from "@/components/toast";
import type { Material, MaterialCreate } from "@/modules/master-data/master-data.schema";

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

  const [categories, setCategories] = useState<{ id: string; name: string }[]>([
    { id: "Material Batu", name: "Material Batu" },
    { id: "Material Pasir", name: "Material Pasir" },
    { id: "Material Campuran", name: "Material Campuran" },
    { id: "Jasa Angkut (Trucking Only)", name: "Jasa Angkut (Trucking Only)" },
  ]);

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
      toast?.error("Gagal memuat daftar barang dan jasa");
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

    if (result.error.code === "DUPLICATE_MATERIAL_CODE" || result.error.code === "CONFLICT") {
      toast?.error("Kode ID Barang sudah tersimpan");
      return { error: { code: result.error.code, message: "Kode ID Barang sudah tersimpan" } };
    } else if (result.error.code === "DUPLICATE_MATERIAL_NAME") {
      toast?.error("Nama Barang dan Jasa sudah tersimpan");
      return {
        error: { code: result.error.code, message: "Nama Barang dan Jasa sudah tersimpan" },
      };
    } else {
      toast?.error("Gagal menambahkan barang/jasa");
      return { error: { code: "UNKNOWN", message: "Gagal menambahkan barang/jasa" } };
    }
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

    if (result.error.code === "DUPLICATE_MATERIAL_CODE" || result.error.code === "CONFLICT") {
      toast?.error("Kode ID Barang sudah tersimpan");
      return { error: { code: result.error.code, message: "Kode ID Barang sudah tersimpan" } };
    }

    if (result.error.code === "DUPLICATE_MATERIAL_NAME") {
      toast?.error("Nama Barang dan Jasa sudah tersimpan");
      return {
        error: { code: result.error.code, message: "Nama Barang dan Jasa sudah tersimpan" },
      };
    }

    toast?.error("Gagal memperbarui data barang/jasa");
    return { error: { code: "UNKNOWN", message: "Gagal memperbarui data barang/jasa" } };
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

    toast?.error("Gagal menghapus barang/jasa");
    return false;
  };

  const handleDownloadTemplate = async (): Promise<void> => {
    const result = await materialsApi.downloadTemplate();
    if (result.ok) {
      const url = window.URL.createObjectURL(result.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = "Template Barang dan Jasa.xlsx";
      a.click();
      window.URL.revokeObjectURL(url);
    } else {
      toast?.error("Gagal mengunduh template");
    }
  };

  const handleImport = async (file: File): Promise<void> => {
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
    const result = await materialsApi.importFile(file);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Barang dan Jasa baru berhasil ditambahkan");
      await fetchList();
    } else {
      if (result.error.code === "DUPLICATE_IMPORT_DATA") {
        toast?.error(result.error.message);
      } else if (
        result.error.code === "INVALID_FILE_FORMAT" ||
        result.error.code === "FILE_TOO_LARGE"
      ) {
        toast?.error(`File tidak valid: ${result.error.message}`);
      } else {
        toast?.error("File gagal tersimpan. Terjadi kesalahan sistem.");
      }
    }
  };

  const handleExport = async (): Promise<void> => {
    const result = await materialsApi.exportData();
    if (result.ok) {
      const url = window.URL.createObjectURL(result.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = "data-barang-jasa.xlsx";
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
