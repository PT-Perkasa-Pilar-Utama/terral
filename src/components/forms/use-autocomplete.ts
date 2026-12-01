"use client";

import { useState, useEffect, useRef } from "react";
import { apiFetch } from "@/lib/api-client";

export type AutocompleteFetcher<TRow> = (query: string, signal: AbortSignal) => Promise<TRow[]>;

export type AutocompleteParams<TRow = unknown> = {
  resource?: string;
  query: string;
  filter?: Record<string, string>;
  debounceMs?: number;
  fetcher?: AutocompleteFetcher<TRow>;
};

// The master data lists of these resources search the name only (UAT 27/11), but an autocomplete
// hides the code and must still find a row by it (BDS_-199), so it asks for both columns.
const CODE_AND_NAME_RESOURCES = new Set(["locations", "drivers"]);

export function useAutocomplete<TRow = unknown>({
  resource,
  query,
  filter,
  debounceMs = 300,
  fetcher,
}: AutocompleteParams<TRow>): {
  items: TRow[];
  loading: boolean;
  error: string | null;
} {
  const [items, setItems] = useState<TRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);

      try {
        if (fetcher) {
          const rows = await fetcher(query, controller.signal);
          setItems(rows || []);
          return;
        }

        if (!resource) {
          setItems([]);
          return;
        }

        const queryParams = new URLSearchParams();
        if (query) queryParams.set("q", query);
        queryParams.set("limit", "20");
        queryParams.set("is_active", "true");

        if (query && CODE_AND_NAME_RESOURCES.has(resource)) {
          queryParams.append("searchColumns", "code");
          queryParams.append("searchColumns", "name");
        }

        if (filter) {
          Object.entries(filter).forEach(([k, v]) => queryParams.set(k, v));
        }

        const res = await apiFetch<TRow[]>(`/master-data/${resource}?${queryParams.toString()}`, {
          signal: controller.signal,
        });

        if (res.ok) {
          setItems(res.data || []);
        } else {
          setError(res.error.message || "Gagal mengambil data");
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
        console.error("Autocomplete fetch error:", err);
        setError("Terjadi kesalahan jaringan");
      } finally {
        setLoading(false);
      }
    }, debounceMs);

    return () => {
      clearTimeout(timer);
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [resource, query, filter, debounceMs, fetcher]);

  return { items, loading, error };
}
