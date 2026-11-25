"use client";

import { useCallback, useState } from "react";

export type DateRangeFilter = {
  from: string;
  to: string;
  /** Only an active range is sent to the API. */
  isActive: boolean;
  setFrom: (value: string) => void;
  setTo: (value: string) => void;
  setActive: (value: boolean) => void;
  /** Bounds to send to the API: undefined while the range is off or the bound is empty. */
  apiFrom: string | undefined;
  apiTo: string | undefined;
};

/**
 * One optional date range with an on/off switch. Entered dates are kept while the range is off,
 * so switching it back on restores them. `onChange` runs on every change; presenters pass
 * `() => setPage(1)` so a new range starts from the first page.
 */
export function useDateRangeFilter(onChange?: () => void, initialActive = false): DateRangeFilter {
  const [from, setFromState] = useState("");
  const [to, setToState] = useState("");
  const [isActive, setActiveState] = useState(initialActive);

  const setFrom = useCallback(
    (value: string) => {
      setFromState(value);
      onChange?.();
    },
    [onChange],
  );
  const setTo = useCallback(
    (value: string) => {
      setToState(value);
      onChange?.();
    },
    [onChange],
  );
  const setActive = useCallback(
    (value: boolean) => {
      setActiveState(value);
      onChange?.();
    },
    [onChange],
  );

  return {
    from,
    to,
    isActive,
    setFrom,
    setTo,
    setActive,
    apiFrom: isActive && from ? from : undefined,
    apiTo: isActive && to ? to : undefined,
  };
}
