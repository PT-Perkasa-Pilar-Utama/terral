"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";

export type SummaryCounts = {
  ongoing: number;
  ready_to_process: number;
};

const POLL_INTERVAL_MS = 30_000;

/** "Ongoing" + 3 -> "Ongoing (3)"; no count (loading / failed / disabled) -> plain label. */
export function withCount(label: string, count: number | undefined): string {
  return count === undefined ? label : `${label} (${count})`;
}

/**
 * Sidebar quantity badges for the Ongoing / Ready To Process tabs.
 *
 * Fetches when `enabled`, again on every `pathname` change, and every 30s. All
 * three triggers share one effect so a navigation resets the timer instead of
 * firing a second request. Failures are silent: no toast, and the counts fall
 * back to `null` so the sidebar shows its plain labels.
 */
export function useSummaryCounts(enabled: boolean, pathname: string): SummaryCounts | null {
  const [counts, setCounts] = useState<SummaryCounts | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let isMounted = true;

    const load = async (): Promise<void> => {
      const res = await apiFetch<SummaryCounts>("/work-orders/summary-counts");
      if (!isMounted) return;
      setCounts(res.ok ? res.data : null);
    };

    void load();
    const timer = setInterval(() => void load(), POLL_INTERVAL_MS);

    return () => {
      isMounted = false;
      clearInterval(timer);
    };
  }, [enabled, pathname]);

  return enabled ? counts : null;
}
