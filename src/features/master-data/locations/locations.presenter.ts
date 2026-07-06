"use client";

import { useState, useEffect, useCallback, useContext } from "react";
import { locationsApi } from "./locations.api";
import { ToastContext } from "@/components/toast";
import { downloadBlob, validateExcelFile } from "@/lib/excel-helpers";
import type { Location, LocationCreate } from "@/modules/master-data/master-data.schema";
import { useMasterDataError } from "@/hooks/use-master-data-error";

export type LocationsPresenterReturn = {
  data: Location[];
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
  editingLocation: Location | null;
  setEditingLocation: (location: Location | null) => void;

  deletingLocation: Location | null;
  setDeletingLocation: (location: Location | null) => void;

  isSubmitting: boolean;
  handleCreate: (
    data: LocationCreate,
  ) => Promise<{ error?: { code: string; message: string } } | true>;
  handleUpdate: (
    data: LocationCreate,
  ) => Promise<{ error?: { code: string; message: string } } | true>;
  handleDelete: () => Promise<boolean>;

  handleDownloadTemplate: () => Promise<void>;
  handleImport: (file: File) => Promise<void>;
  handleExport: () => Promise<void>;

  refetch: () => void;
};

export function useLocationsPresenter(): LocationsPresenterReturn {
  const [data, setData] = useState<Location[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [deletingLocation, setDeletingLocation] = useState<Location | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    const result = await locationsApi.getLocationsRaw(page, limit, debouncedQuery);

    if (result.ok) {
      setData(result.data.items);
      setTotalCount(result.data.meta.total);
    } else {
      toast?.error(result.error?.message || "Gagal memuat daftar lokasi");
    }
    setIsLoading(false);
  }, [page, limit, debouncedQuery, toast]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const handleError = useMasterDataError();

  const handleCreate = async (
    payload: LocationCreate,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    setIsSubmitting(true);
    const result = await locationsApi.createLocation(payload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Lokasi baru berhasil ditambahkan");
      setModalMode(null);
      await fetchList();
      return true;
    }

    return handleError(result.error, "Gagal menambahkan lokasi", {
      DUPLICATE_LOCATION_CODE: "Lokasi sudah pernah ditambahkan",
      DUPLICATE_LOCATION_NAME: "Lokasi sudah pernah ditambahkan",
      CONFLICT: "Lokasi sudah pernah ditambahkan",
    });
  };

  const handleUpdate = async (
    payload: LocationCreate,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    if (!editingLocation) return true;

    setIsSubmitting(true);
    const result = await locationsApi.updateLocation(editingLocation.id, payload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Lokasi berhasil diperbaharui");
      setModalMode(null);
      setEditingLocation(null);
      await fetchList();
      return true;
    }

    return handleError(result.error, "Gagal memperbarui data lokasi", {
      DUPLICATE_LOCATION_CODE: "Lokasi sudah pernah ditambahkan",
      DUPLICATE_LOCATION_NAME: "Lokasi sudah pernah ditambahkan",
      CONFLICT: "Lokasi sudah pernah ditambahkan",
    });
  };

  const handleDelete = async (): Promise<boolean> => {
    if (!deletingLocation) return false;
    setIsSubmitting(true);
    const result = await locationsApi.deleteLocation(deletingLocation.id);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Lokasi berhasil dihapus");
      setDeletingLocation(null);
      await fetchList();
      return true;
    }

    const message = result.error.message || "Gagal menghapus lokasi";
    toast?.error(message);
    return false;
  };

  const handleDownloadTemplate = async (): Promise<void> => {
    const result = await locationsApi.downloadTemplate();
    if (result.ok) {
      downloadBlob(result.data, "Template Data Lokasi.xlsx");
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
    const result = await locationsApi.importFile(file);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Lokasi baru berhasil ditambahkan");
      await fetchList();
    } else {
      if (result.error.code === "VALIDATION_ERROR") {
        toast?.error(`File gagal tersimpan. ${result.error.message}`);
      } else if (result.error.code === "INVALID_IMPORT_DATA") {
        const rawDetails: unknown = result.error.details;
        const details = Array.isArray(rawDetails)
          ? rawDetails.filter(
              (d): d is { row?: number; key?: string; field?: string; message: string } =>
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
              if (d.field === "code") col = " (Kode Lokasi)";
              else if (d.field === "name") col = " (Lokasi Asal dan Tujuan)";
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
    const result = await locationsApi.exportData();
    if (result.ok) {
      downloadBlob(result.data, "data-lokasi.xlsx");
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
    editingLocation,
    setEditingLocation,
    deletingLocation,
    setDeletingLocation,
    isSubmitting,
    handleCreate,
    handleUpdate,
    handleDelete,
    handleDownloadTemplate,
    handleImport,
    handleExport,
    refetch: fetchList,
  };
}
