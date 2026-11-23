"use client";

import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ToastContext } from "@/components/toast";
import type { ApiResult } from "@/lib/api-client";

type UseBulkSelectionParams<T extends { id: string }> = {
  /** Rows of the current page. */
  rows: readonly T[];
  page: number;
  setPage: (page: number) => void;
  /** Changing this value (page, page size, search...) clears the selection. */
  resetKey: string;
  bulkDelete: (ids: string[]) => Promise<ApiResult<unknown>>;
  refetch: () => void;
  /** Lowercase entity name used in toasts, e.g. "pelanggan". */
  itemLabel: string;
};

export type BulkSelection = {
  selectedIds: string[];
  isSelected: (id: string) => boolean;
  toggleRow: (id: string) => void;
  toggleAll: () => void;
  allSelected: boolean;
  someSelected: boolean;
  isConfirmOpen: boolean;
  openConfirm: () => void;
  closeConfirm: () => void;
  isBulkDeleting: boolean;
  confirmBulkDelete: () => Promise<void>;
};

/**
 * Row selection plus the confirm / delete / refetch flow for Master Data bulk
 * delete. Selection is distinct from the single-row `deleting<Entity>` state.
 */
export function useBulkSelection<T extends { id: string }>({
  rows,
  page,
  setPage,
  resetKey,
  bulkDelete,
  refetch,
  itemLabel,
}: UseBulkSelectionParams<T>): BulkSelection {
  const toast = useContext(ToastContext);
  const [picked, setPicked] = useState<string[]>([]);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  useEffect(() => {
    setPicked((prev) => (prev.length === 0 ? prev : []));
    setIsConfirmOpen(false);
  }, [resetKey]);

  const rowIds = useMemo(() => rows.map((row) => row.id), [rows]);

  // Only ids that are still on the page count, so a refetch can never leave a
  // stale selection behind.
  const selectedIds = useMemo(() => {
    const present = new Set(rowIds);
    return picked.filter((id) => present.has(id));
  }, [picked, rowIds]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const allSelected = rowIds.length > 0 && selectedIds.length === rowIds.length;
  const someSelected = selectedIds.length > 0 && !allSelected;

  const isSelected = useCallback((id: string) => selectedSet.has(id), [selectedSet]);

  const toggleRow = useCallback((id: string) => {
    setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const toggleAll = useCallback(() => {
    setPicked(allSelected ? [] : rowIds);
  }, [allSelected, rowIds]);

  const openConfirm = useCallback(() => setIsConfirmOpen(true), []);
  const closeConfirm = useCallback(() => setIsConfirmOpen(false), []);

  const confirmBulkDelete = useCallback(async () => {
    if (selectedIds.length === 0) return;

    setIsBulkDeleting(true);
    const result = await bulkDelete(selectedIds);
    setIsBulkDeleting(false);
    setIsConfirmOpen(false);

    if (!result.ok) {
      // The API is atomic, so nothing was deleted: keep the selection for a retry.
      toast?.error(result.error.message || `Gagal menghapus ${itemLabel}`);
      return;
    }

    toast?.success(`${selectedIds.length} ${itemLabel} berhasil dihapus`);
    const emptiesPage = selectedIds.length === rowIds.length;
    setPicked([]);

    // Deleting every row of the last page would refetch an out-of-range page.
    if (emptiesPage && page > 1) setPage(page - 1);
    else refetch();
  }, [selectedIds, rowIds, bulkDelete, toast, itemLabel, page, setPage, refetch]);

  return {
    selectedIds,
    isSelected,
    toggleRow,
    toggleAll,
    allSelected,
    someSelected,
    isConfirmOpen,
    openConfirm,
    closeConfirm,
    isBulkDeleting,
    confirmBulkDelete,
  };
}
