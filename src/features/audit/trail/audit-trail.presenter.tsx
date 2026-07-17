"use client";

import { useState, useCallback, useEffect } from "react";
import type { JSX } from "react";
import { AuditTrailView } from "./audit-trail.view";
import type {
  AuditTrailState,
  AuditFilters,
  AuditLog,
  RecordOptionItem,
} from "./audit-trail.model";
import { getAuditLogs, exportAuditLogs, getRecordOptions } from "./audit-trail-api";

type PresenterState = AuditTrailState;

const DEFAULT_FILTERS: AuditFilters = {
  module: "work_orders",
  action: "update",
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
    originalLogs: [],
    isLoading: true,
    isExporting: false,
    error: null,
    exportError: null,
    filters: DEFAULT_FILTERS,
    sort: { column: null, direction: "asc" },
    meta: { page: 1, limit: 10, total: 0 },
  });

  const fetchAuditLogs = useCallback(async (filters: AuditFilters, page: number, limit: number) => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    const result = await getAuditLogs({ ...filters, page, limit });

    if (result.ok) {
      setState((prev) => ({
        ...prev,
        logs: result.data.data,
        originalLogs: result.data.data,
        meta: { page, limit, total: result.data.meta.total },
        isLoading: false,
        sort: { column: null, direction: "asc" },
      }));
    } else {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: result.error.message,
      }));
    }
  }, []);

  useEffect(() => {
    void fetchAuditLogs(state.filters, state.meta.page, state.meta.limit);
  }, [state.filters, state.meta.page, state.meta.limit, fetchAuditLogs]);

  const handleFilterChange = useCallback((key: keyof AuditFilters, value: string) => {
    setState((prev) => ({
      ...prev,
      filters: { ...prev.filters, [key]: value },
      meta: { ...prev.meta, page: 1 },
    }));
  }, []);

  const handlePageChange = useCallback((page: number) => {
    setState((prev) => ({ ...prev, meta: { ...prev.meta, page } }));
  }, []);

  const handleLimitChange = useCallback((limit: number) => {
    setState((prev) => ({ ...prev, meta: { ...prev.meta, limit, page: 1 } }));
  }, []);

  const handleExportExcel = useCallback(async () => {
    setState((prev) => ({ ...prev, isExporting: true, exportError: null }));

    const result = await exportAuditLogs(state.filters);

    if (result.ok) {
      const url = URL.createObjectURL(result.data);
      const a = document.createElement("a");
      a.href = url;
      const dateStr = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta",
      }).format(new Date());
      a.download = `audit-trail-${dateStr}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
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

      let direction: "asc" | "desc" | null = "asc";
      if (isSameColumn) {
        if (prev.sort.direction === "asc") direction = "desc";
        else if (prev.sort.direction === "desc") direction = null;
      }

      if (direction === null) {
        return { ...prev, sort: { column: null, direction: "asc" }, logs: prev.originalLogs };
      }

      const getValue = (obj: AuditLog, path: string): string => {
        const value = path.split(".").reduce<unknown>((acc, key) => {
          if (isRecord(acc) && key in acc) return acc[key];
          return undefined;
        }, obj);
        return String(value ?? "");
      };

      const sorted = [...prev.originalLogs].sort((a, b) => {
        const aVal = getValue(a, column);
        const bVal = getValue(b, column);
        return direction === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      });

      return { ...prev, sort: { column, direction }, logs: sorted };
    });
  }, []);

  const handleSearchRecordOptions = useCallback(
    async (q: string, signal: AbortSignal): Promise<RecordOptionItem[]> => {
      const result = await getRecordOptions(q, signal);
      return result.ok ? result.data : [];
    },
    [],
  );

  return (
    <AuditTrailView
      logs={state.logs}
      originalLogs={state.originalLogs}
      isLoading={state.isLoading}
      isExporting={state.isExporting}
      error={state.error}
      exportError={state.exportError}
      filters={state.filters}
      meta={state.meta}
      sort={state.sort}
      onFilterChange={handleFilterChange}
      onExportExcel={() => void handleExportExcel()}
      onSort={handleSort}
      onPageChange={handlePageChange}
      onLimitChange={handleLimitChange}
      searchRecordOptions={handleSearchRecordOptions}
    />
  );
}
