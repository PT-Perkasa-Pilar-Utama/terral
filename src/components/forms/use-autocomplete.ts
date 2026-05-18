import { useState, useEffect, useRef } from "react";
import { apiFetch } from "@/lib/api-client";

export type AutocompleteParams = {
  resource: string;
  query: string;
  filter?: Record<string, string>;
  debounceMs?: number;
};

export function useAutocomplete<TRow = unknown>({
  resource,
  query,
  filter,
  debounceMs = 300,
}: AutocompleteParams): {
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
        const queryParams = new URLSearchParams();
        if (query) queryParams.set("q", query);
        queryParams.set("limit", "20");
        queryParams.set("is_active", "true");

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
        if (err instanceof Error && err.name !== "AbortError") {
          console.error("Autocomplete fetch error:", err);
          setError("Terjadi kesalahan jaringan");
        } else if (!(err instanceof Error)) {
          console.error("Autocomplete fetch error:", err);
          setError("Terjadi kesalahan jaringan");
        }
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
  }, [resource, query, filter, debounceMs]);

  return { items, loading, error };
}
