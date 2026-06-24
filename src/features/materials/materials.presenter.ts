"use client";

import { useState, useEffect, useCallback, useContext } from "react";
import { materialsApi } from "./materials.api";
import { ToastContext } from "@/components/toast";

import type { Material } from "@/modules/master-data/master-data.schema";
import type { materialsCreateRequest } from "@/modules/master-data/materials-create/materials-create.schema";
import type { materialsUpdateRequest } from "@/modules/master-data/materials-update/materials-update.schema";

export type MutationResult = { ok: true } | { ok: false; error: { code: string; message: string } };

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

  sortBy: string;
  sortOrder: "asc" | "desc";
  handleSort: (column: string) => void;

  modalMode: "create" | "edit" | null;
  setModalMode: (mode: "create" | "edit" | null) => void;
  editingMaterial: Material | null;
  setEditingMaterial: (material: Material | null) => void;

  deletingMaterial: Material | null;
  setDeletingMaterial: (material: Material | null) => void;

  isSubmitting: boolean;
  handleCreate: (data: materialsCreateRequest) => Promise<MutationResult>;
  handleUpdate: (data: materialsUpdateRequest) => Promise<MutationResult>;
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
  const [sortBy, setSortBy] = useState<string>("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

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

  // toast intentionally excluded from deps: ToastContext's value is not
  // guaranteed to be referentially stable across renders, which would
  // otherwise re-create fetchList (and re-trigger the effect below) on every
  // render and cause a refetch loop. toast.error/success are only used as
  // fire-and-forget side effects here, not as data this callback depends on.
  const fetchList = useCallback(async () => {
    setIsLoading(true);
    const result = await materialsApi.getMaterials(page, limit, debouncedQuery, sortBy, sortOrder);

    if (result.ok) {
      setData(result.data.data);
      setTotalCount(result.data.meta.total);
    } else {
      toast?.error("Gagal memuat daftar Barang dan Jasa");
    }
    setIsLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit, debouncedQuery, sortBy, sortOrder]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  useEffect(() => {
    async function loadCategories() {
      const res = await materialsApi.getCategories();
      if (res.ok && res.data && res.data.length > 0) {
        setCategories(res.data);
      }
    }
    void loadCategories();
  }, []);

  const handleCreate = async (payload: materialsCreateRequest): Promise<MutationResult> => {
    setIsSubmitting(true);
    const result = await materialsApi.createMaterial(payload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Barang/Jasa baru berhasil ditambahkan");
      setModalMode(null);
      fetchList();
      return { ok: true };
    }
    if (result.error?.code === "DUPLICATE_MATERIAL_CODE" || result.error?.code === "CONFLICT") {
      toast?.error("Kode Barang/Jasa sudah terdaftar");
      return {
        ok: false,
        error: { code: result.error.code, message: "Kode Barang/Jasa sudah terdaftar" },
      };
    }
    toast?.error("Gagal menambahkan Barang/Jasa");
    return { ok: false, error: { code: "UNKNOWN", message: "Gagal" } };
  };

  const handleUpdate = async (payload: materialsUpdateRequest): Promise<MutationResult> => {
    if (!editingMaterial) {
      return { ok: false, error: { code: "NO_TARGET", message: "Tidak ada data yang dipilih" } };
    }
    setIsSubmitting(true);
    const result = await materialsApi.updateMaterial(editingMaterial.id, payload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Data berhasil diperbaharui");
      setModalMode(null);
      setEditingMaterial(null);
      fetchList();
      return { ok: true };
    }
    toast?.error("Gagal memperbarui data");
    return { ok: false, error: { code: "UNKNOWN", message: "Gagal" } };
  };

  const handleDelete = async (): Promise<boolean> => {
    if (!deletingMaterial) return false;
    setIsSubmitting(true);
    const result = await materialsApi.deleteMaterial(deletingMaterial.id);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Data berhasil dihapus");
      setDeletingMaterial(null);
      fetchList();
      return true;
    }
    toast?.error("Gagal menghapus data");
    return false;
  };

  const handleDownloadTemplate = async (): Promise<void> => {
    const result = await materialsApi.downloadTemplate();
    if (result.ok) {
      const url = window.URL.createObjectURL(result.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = "template-barang-jasa.xlsx";
      a.click();
      window.URL.revokeObjectURL(url);
    } else {
      toast?.error("Gagal mengunduh template");
    }
  };

  const handleImport = async (file: File): Promise<void> => {
    const allowedExts = [".xlsx", ".xls"];
    const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    if (!allowedExts.includes(ext)) {
      toast?.error("File harus format Excel");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast?.error("Maksimal 5 MB");
      return;
    }

    setIsSubmitting(true);
    const result = await materialsApi.importFile(file);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Data berhasil diimpor");
      fetchList();
    } else {
      toast?.error("File gagal tersimpan");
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

  const handleSort = (column: string): void => {
    if (sortBy === column) {
      if (sortOrder === "asc") {
        setSortOrder("desc");
      } else {
        setSortBy("");
        setSortOrder("asc");
      }
    } else {
      setSortBy(column);
      setSortOrder("asc");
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
    sortBy,
    sortOrder,
    handleSort,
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
