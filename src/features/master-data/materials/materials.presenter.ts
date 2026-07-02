"use client";

import { useState, useEffect, useCallback, useContext } from "react";
import { materialsApi } from "./materials.api";
import { ToastContext } from "@/components/toast";
import { downloadBlob, validateExcelFile, formatImportDuplicateError } from "./materials.helpers";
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

  const NAME_ALREADY_EXISTS_MESSAGE = "Nama Barang dan Jasa sudah tersimpan";

  // NOTE: this only checks `data`, i.e. the currently loaded page. It cannot
  // see materials on other pages, so it's a best-effort FE guard, not a full
  // substitute for a server-side uniqueness check across the whole dataset.
  const isDuplicateName = (name: string, excludeId?: string): boolean => {
    const normalized = name.trim().toLowerCase();
    return data.some(
      (material) => material.id !== excludeId && material.name.trim().toLowerCase() === normalized,
    );
  };

  const handleCreate = async (
    payload: MaterialCreate,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    if (isDuplicateName(payload.name)) {
      toast?.error(NAME_ALREADY_EXISTS_MESSAGE);
      return {
        error: { code: "DUPLICATE_MATERIAL_NAME", message: NAME_ALREADY_EXISTS_MESSAGE },
      };
    }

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

    if (result.error.code === "DUPLICATE_MATERIAL_NAME") {
      toast?.error(NAME_ALREADY_EXISTS_MESSAGE);
      return { error: { code: result.error.code, message: NAME_ALREADY_EXISTS_MESSAGE } };
    }

    if (result.error.code === "DUPLICATE_MATERIAL_CODE" || result.error.code === "CONFLICT") {
      toast?.error("Kode ID Barang sudah tersimpan");
      return { error: { code: result.error.code, message: "Kode ID Barang sudah tersimpan" } };
    } else {
      toast?.error("Gagal menambahkan barang/jasa");
      return { error: { code: "UNKNOWN", message: "Gagal menambahkan barang/jasa" } };
    }
  };

  const handleUpdate = async (
    payload: MaterialCreate,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    if (!editingMaterial) return true;

    if (isDuplicateName(payload.name, editingMaterial.id)) {
      toast?.error(NAME_ALREADY_EXISTS_MESSAGE);
      return {
        error: { code: "DUPLICATE_MATERIAL_NAME", message: NAME_ALREADY_EXISTS_MESSAGE },
      };
    }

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

    if (result.error.code === "DUPLICATE_MATERIAL_NAME") {
      toast?.error(NAME_ALREADY_EXISTS_MESSAGE);
      return { error: { code: result.error.code, message: NAME_ALREADY_EXISTS_MESSAGE } };
    }

    if (result.error.code === "DUPLICATE_MATERIAL_CODE" || result.error.code === "CONFLICT") {
      toast?.error("Kode ID Barang sudah tersimpan");
      return { error: { code: result.error.code, message: "Kode ID Barang sudah tersimpan" } };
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
      downloadBlob(result.data, "Template Barang dan Jasa.xlsx");
    } else {
      toast?.error("Gagal mengunduh template");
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
      if (result.error.code === "DUPLICATE_IMPORT_DATA") {
        toast?.error(formatImportDuplicateError(result.error.details));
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
      downloadBlob(result.data, "data-barang-jasa.xlsx");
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
