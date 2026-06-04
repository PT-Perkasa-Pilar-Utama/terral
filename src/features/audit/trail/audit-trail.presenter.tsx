"use client";

import { useState, useCallback, useEffect } from "react";
import type { JSX } from "react";
import { AuditTrailView } from "./audit-trail.view";
import type { AuditTrailState, AuditFilters, AuditLog } from "./audit-trail.model";
import { apiFetch } from "@/lib/api-client";

type SortState = {
  column: keyof AuditLog | null;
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

export function AuditTrailPresenter(): JSX.Element {
  const [state, setState] = useState<PresenterState>({
    logs: [],
    isLoading: true,
    error: null,
    filters: DEFAULT_FILTERS,
    sort: { column: null, direction: "asc" },
  });

  const fetchAuditLogs = useCallback(async (filters: AuditFilters) => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    const params = new URLSearchParams();
    if (filters.module) params.set("module", filters.module);
    if (filters.action) params.set("action", filters.action);
    if (filters.record_id) params.set("record_id", filters.record_id);
    if (filters.date_from) params.set("date_from", filters.date_from);
    if (filters.date_to) params.set("date_to", filters.date_to);
    if (filters.user_id) params.set("user_id", filters.user_id);
    params.set("page", "1");
    params.set("limit", "20");

    const result = await apiFetch<AuditLog[]>(`/audit?${params.toString()}`);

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

  const handleExportExcel = useCallback(() => {
    // TODO(FE-S2-11): call POST /audit/export and open download_url — blocked on FE-S2-11
  }, []);

  const handleSort = useCallback((column: string) => {
    setState((prev) => {
      const isSameColumn = prev.sort.column === column;
      const direction = isSameColumn && prev.sort.direction === "asc" ? "desc" : "asc";
      const getValue = (obj: AuditLog, path: string): string => {
        const value = path.split(".").reduce<unknown>((acc, key) => {
          if (acc !== null && typeof acc === "object" && key in acc) {
            return (acc as Record<string, unknown>)[key];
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
        sort: { column: column as keyof AuditLog, direction },
        logs: sorted,
      };
    });
  }, []);

  return (
    <AuditTrailView
      logs={state.logs}
      isLoading={state.isLoading}
      error={state.error}
      filters={state.filters}
      onFilterChange={handleFilterChange}
      onExportExcel={handleExportExcel}
      onSort={handleSort}
    />
  );
}
