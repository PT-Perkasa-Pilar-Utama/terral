"use client";

import { useState, useCallback, useEffect } from "react";
import type { JSX } from "react";
import { AuditTrailView } from "./audit-trail.view";
import type { AuditTrailState, AuditFilters, AuditLog } from "./audit-trail.model";
import { getAuditLogs, exportAuditLogs } from "./audit-trail-api";

type SortState = {
  column: string | null;
  direction: "asc" | "desc";
};

type PresenterState = AuditTrailState & { sort: SortState };

const DEFAULT_FILTERS: AuditFilters = {
  module: "",
  action: "",
  record_id: "",
  date_from: "",
  date_to: "",
  user_id: "",
};

const isRecord = (val: unknown): val is Record<string, unknown> =>
  val !== null && typeof val === "object";

export function AuditTrailPresenter(): JSX.Element {
  const [state, setState] = useState<PresenterState>({
    logs: [],
    isLoading: true,
    isExporting: false,
    error: null,
    exportError: null,
    filters: DEFAULT_FILTERS,
    sort: { column: null, direction: "asc" },
  });

  const fetchAuditLogs = useCallback(async (filters: AuditFilters) => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    const result = await getAuditLogs({ ...filters, page: 1, limit: 20 });

    if (result.ok) {
      setState((prev) => ({ ...prev, logs: result.data, isLoading: false }));
    } else {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: result.error.message,
      }));
    }
  }, []);

  useEffect(() => {
    fetchAuditLogs(state.filters);
  }, [state.filters, fetchAuditLogs]);

  const handleFilterChange = useCallback((key: keyof AuditFilters, value: string) => {
    setState((prev) => ({
      ...prev,
      filters: { ...prev.filters, [key]: value },
    }));
  }, []);

  const handleExportExcel = useCallback(async () => {
    let shouldProceed = false;
    setState((prev) => {
      if (prev.isExporting) return prev;
      shouldProceed = true;
      return { ...prev, isExporting: true, exportError: null };
    });
    if (!shouldProceed) return;

    const result = await exportAuditLogs(state.filters);

    if (result.ok) {
      const blob = result.data;
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const dateStr = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(
        new Date(),
      );
      a.download = `audit-trail-${dateStr}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setState((prev) => ({ ...prev, isExporting: false }));
    } else {
      setState((prev) => ({
        ...prev,
        isExporting: false,
        exportError: result.error.message,
      }));
    }
  }, [state.filters]);

  const handleSort = useCallback((column: string) => {
    setState((prev) => {
      const isSameColumn = prev.sort.column === column;
      const direction = isSameColumn && prev.sort.direction === "asc" ? "desc" : "asc";
      const getValue = (obj: AuditLog, path: string): string => {
        const value = path.split(".").reduce<unknown>((acc, key) => {
          if (isRecord(acc) && key in acc) {
            return acc[key];
          }
          return undefined;
        }, obj);
        return String(value ?? "");
      };
      const sorted = [...prev.logs].sort((a, b) => {
        const aVal = getValue(a, column);
        const bVal = getValue(b, column);
        return direction === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      });
      return {
        ...prev,
        sort: { column, direction },
        logs: sorted,
      };
    });
  }, []);

  return (
    <AuditTrailView
      logs={state.logs}
      isLoading={state.isLoading}
      isExporting={state.isExporting}
      error={state.error}
      exportError={state.exportError}
      filters={state.filters}
      onFilterChange={handleFilterChange}
      onExportExcel={handleExportExcel}
      onSort={handleSort}
    />
  );
}
