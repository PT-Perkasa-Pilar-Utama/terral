"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import type { JSX } from "react";
import { AuditTrailView } from "./audit-trail.view";
import type {
  AuditTrailState,
  AuditFilters,
  AuditLog,
  AuditMeta,
  RecordOptionItem,
} from "./audit-trail.model";
import { getAuditLogs, exportAuditLogs, getRecordOptions } from "./audit-trail-api";

type SortState = {
  column: string | null;
  direction: "asc" | "desc";
};

type PresenterState = AuditTrailState & { sort: SortState };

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

const computeDisplayTotalCount = (meta: AuditMeta, logsLength: number): number => {
  if (meta.total > 0) return meta.total;
  if (logsLength === meta.limit) return meta.page * meta.limit + 1;
  return (meta.page - 1) * meta.limit + logsLength;
};

export function AuditTrailPresenter(): JSX.Element {
  const [state, setState] = useState<PresenterState>({
    logs: [],
    isLoading: true,
    isExporting: false,
    error: null,
    exportError: null,
    filters: DEFAULT_FILTERS,
    sort: { column: null, direction: "asc" },
    meta: { page: 1, limit: 20, total: 0 },
    displayTotalCount: 0,
  });

  const filtersRef = useRef(state.filters);
  const pageRef = useRef(state.meta.page);
  const limitRef = useRef(state.meta.limit);

  filtersRef.current = state.filters;
  pageRef.current = state.meta.page;
  limitRef.current = state.meta.limit;

  const fetchAuditLogs = useCallback(async (filters: AuditFilters, page: number, limit: number) => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    const result = await getAuditLogs({ ...filters, page, limit });

    if (result.ok) {
      setState((prev) => ({
        ...prev,
        logs: result.data.data.slice(0, limit),
        meta: { page, limit, total: result.data.meta.total },
        displayTotalCount: computeDisplayTotalCount(
          { page, limit, total: result.data.meta.total },
          result.data.data.length,
        ),
        isLoading: false,
      }));
    } else {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: result.error.message,
      }));
    }
  }, []);

  const filterKey = JSON.stringify(state.filters);
  useEffect(() => {
    void fetchAuditLogs(filtersRef.current, pageRef.current, limitRef.current);
  }, [filterKey, state.meta.page, state.meta.limit, fetchAuditLogs]);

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

    const result = await exportAuditLogs(filtersRef.current);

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
  }, []);

  const handleSort = useCallback((column: string) => {
    setState((prev) => {
      const isSameColumn = prev.sort.column === column;
      const direction = isSameColumn && prev.sort.direction === "asc" ? "desc" : "asc";

      const getValue = (obj: AuditLog, path: string): string => {
        const value = path.split(".").reduce<unknown>((acc, key) => {
          if (isRecord(acc) && key in acc) return acc[key];
          return undefined;
        }, obj);
        return String(value ?? "");
      };

      const sorted = [...prev.logs].sort((a, b) => {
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
      isLoading={state.isLoading}
      isExporting={state.isExporting}
      error={state.error}
      exportError={state.exportError}
      filters={state.filters}
      meta={state.meta}
      displayTotalCount={computeDisplayTotalCount(state.meta, state.logs.length)}
      onFilterChange={handleFilterChange}
      onExportExcel={() => void handleExportExcel()}
      onSort={handleSort}
      onPageChange={handlePageChange}
      onLimitChange={handleLimitChange}
      searchRecordOptions={handleSearchRecordOptions}
    />
  );
}
