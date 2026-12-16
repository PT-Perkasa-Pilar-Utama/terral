"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api-client";

export type SummaryCounts = {
  ongoing: number;
  ready_to_process: number;
};

export type SummaryCountsResult = {
  counts: SummaryCounts | null;
  refresh: () => Promise<void>;
};

const POLL_INTERVAL_MS = 30_000;

function hasCountsChanged(previous: SummaryCounts, next: SummaryCounts): boolean {
  return previous.ongoing !== next.ongoing || previous.ready_to_process !== next.ready_to_process;
}

/**
 * Sidebar quantity badges for the Ongoing / Ready To Process tabs.
 *
 * Fetches when `enabled`, again on every `pathname` change, and every 30s. All
 * three triggers share one effect so a navigation resets the timer instead of
 * firing a second request. Failures are silent: no toast, and the counts fall
 * back to `null` so the sidebar shows its plain labels.
 *
 * `onCountsChange` fires only when a 30s poll sees different counts than the
 * previous response. Navigation and `refresh()` never fire it, because their
 * callers already re-fetch the list themselves.
 */
export function useSummaryCounts(
  enabled: boolean,
  pathname: string,
  onCountsChange?: () => void,
): SummaryCountsResult {
  const [counts, setCounts] = useState<SummaryCounts | null>(null);

  const isMountedRef = useRef(true);
  const previousRef = useRef<SummaryCounts | null>(null);
  const onCountsChangeRef = useRef(onCountsChange);
  onCountsChangeRef.current = onCountsChange;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const load = useCallback(async (notifyOnChange: boolean): Promise<void> => {
    const res = await apiFetch<SummaryCounts>("/work-orders/summary-counts");
    if (!isMountedRef.current) return;

    if (!res.ok) {
      setCounts(null);
      return;
    }

    const previous = previousRef.current;
    previousRef.current = res.data;
    setCounts(res.data);

    if (notifyOnChange && previous !== null && hasCountsChanged(previous, res.data)) {
      onCountsChangeRef.current?.();
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;

    void load(false);
    const timer = setInterval(() => void load(true), POLL_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [enabled, pathname, load]);

  const refresh = useCallback(async (): Promise<void> => {
    if (!enabled) return;
    await load(false);
  }, [enabled, load]);

  return { counts: enabled ? counts : null, refresh };
}
