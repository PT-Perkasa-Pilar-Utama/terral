"use client";

import { useState, useEffect, useCallback, useContext } from "react";
import { travelAllowanceRatesApi } from "./travel-allowance-rates.api";
import { ToastContext } from "@/components/toast";
import { downloadBlob, validateExcelFile } from "@/lib/excel-helpers";
import type {
  TravelAllowanceRate,
  TravelAllowanceRateCreate,
} from "@/modules/master-data/master-data.schema";
import { useMasterDataError } from "@/hooks/use-master-data-error";

export type TravelAllowanceRatesPresenterReturn = {
  data: TravelAllowanceRate[];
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
  editingRate: TravelAllowanceRate | null;
  setEditingRate: (rate: TravelAllowanceRate | null) => void;

  deletingRate: TravelAllowanceRate | null;
  setDeletingRate: (rate: TravelAllowanceRate | null) => void;

  isSubmitting: boolean;
  handleCreate: (
    data: TravelAllowanceRateCreate,
  ) => Promise<{ error?: { code: string; message: string } } | true>;
  handleUpdate: (
    data: TravelAllowanceRateCreate,
  ) => Promise<{ error?: { code: string; message: string } } | true>;
  handleDelete: () => Promise<boolean>;

  handleDownloadTemplate: () => Promise<void>;
  handleImport: (file: File) => Promise<void>;
  handleExport: () => Promise<void>;

  refetch: () => void;
};

export function useTravelAllowanceRatesPresenter(): TravelAllowanceRatesPresenterReturn {
  const [data, setData] = useState<TravelAllowanceRate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingRate, setEditingRate] = useState<TravelAllowanceRate | null>(null);
  const [deletingRate, setDeletingRate] = useState<TravelAllowanceRate | null>(null);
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
    const result = await travelAllowanceRatesApi.getTravelAllowanceRatesRaw(
      page,
      limit,
      debouncedQuery,
    );

    if (result.ok) {
      setData(result.data.items);
      setTotalCount(result.data.meta.total);
    } else {
      toast?.error(result.error?.message || "Gagal memuat daftar uang jalan");
    }
    setIsLoading(false);
  }, [page, limit, debouncedQuery, toast]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const handleError = useMasterDataError();

  const handleCreate = async (
    payload: TravelAllowanceRateCreate,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    setIsSubmitting(true);
    const result = await travelAllowanceRatesApi.createTravelAllowanceRate(payload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Uang Jalan berhasil ditambahkan");
      setModalMode(null);
      await fetchList();
      return true;
    }

    return handleError(result.error, "Gagal menambahkan uang jalan", {
      DUPLICATE_TRAVEL_ALLOWANCE_RULE: "Aturan Uang Jalan sudah tersimpan",
      CONFLICT: "Aturan Uang Jalan sudah tersimpan",
    });
  };

  const handleUpdate = async (
    payload: TravelAllowanceRateCreate,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    if (!editingRate) return true;

    setIsSubmitting(true);
    const result = await travelAllowanceRatesApi.updateTravelAllowanceRate(editingRate.id, payload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Uang Jalan berhasil diperbaharui");
      setModalMode(null);
      setEditingRate(null);
      await fetchList();
      return true;
    }

    return handleError(result.error, "Gagal memperbarui uang jalan", {
      DUPLICATE_TRAVEL_ALLOWANCE_RULE: "Aturan Uang Jalan sudah tersimpan",
      CONFLICT: "Aturan Uang Jalan sudah tersimpan",
    });
  };

  const handleDelete = async (): Promise<boolean> => {
    if (!deletingRate) return false;
    setIsSubmitting(true);
    const result = await travelAllowanceRatesApi.deleteTravelAllowanceRate(deletingRate.id);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Aturan Uang Jalan berhasil dihapus");
      setDeletingRate(null);
      await fetchList();
      return true;
    }

    const message = result.error.message || "Gagal menghapus uang jalan";
    toast?.error(message);
    return false;
  };

  const handleDownloadTemplate = async (): Promise<void> => {
    const result = await travelAllowanceRatesApi.downloadTemplate();
    if (result.ok) {
      downloadBlob(result.data, "Template Uang Jalan.xlsx");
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
    const result = await travelAllowanceRatesApi.importFile(file);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Aturan Uang Jalan baru berhasil ditambahkan");
      await fetchList();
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
              return `Baris ${d.row ?? "N/A"}`;
            })
            .join(", ");
          messages.push(`Terdapat ${duplicates.length} data duplikat. Data duplikat di ${rows}.`);
        }
        if (others.length > 0) {
          const otherMsg = others.map((d) => `Baris ${d.row ?? "N/A"}: ${d.message}`).join("\n");
          messages.push(`Terdapat kesalahan format pada baris tertentu:\n${otherMsg}`);
        }

        if (duplicates.length === 0 && others.length === 0) {
          toast?.error("File gagal tersimpan. File Import Kosong atau Tidak Valid");
        } else {
          toast?.error(`File gagal tersimpan. ${messages.join("\n\n")}`);
        }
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
    const result = await travelAllowanceRatesApi.exportData();
    if (result.ok) {
      downloadBlob(result.data, "data-uang-jalan.xlsx");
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
    editingRate,
    setEditingRate,
    deletingRate,
    setDeletingRate,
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
