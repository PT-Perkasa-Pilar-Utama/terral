"use client";

import { HistorySection } from "./components/history-section";

export function VoucherHistoryMobileView() {
  return (
    <div className="p-4 bg-slate-50 min-h-full lg:hidden">
      <HistorySection />
    </div>
  );
}
