"use client";

import type { JSX } from "react";
import { HistorySection } from "./components/history-section";

export function VoucherHistoryMobileView(): JSX.Element {
  return (
    <div className="p-4 bg-slate-50 min-h-full lg:hidden">
      <HistorySection isMobileMode={true} />
    </div>
  );
}
