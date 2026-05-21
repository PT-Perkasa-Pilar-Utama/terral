"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { FilterBar } from "@/features/work-orders/components/filter-bar";

export default function WorkOrdersLayout({ children }: { children: ReactNode }): React.JSX.Element {
  const pathname = usePathname();

  const isListPage = [
    "/work-orders/ongoing",
    "/work-orders/ready-to-process",
    "/work-orders/done",
  ].includes(pathname);

  if (!isListPage) {
    return (
      <div className="p-6 md:p-8 w-full max-w-[1400px] mx-auto flex flex-col h-full bg-white">
        {children}
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 w-full max-w-[1400px] mx-auto flex flex-col h-full bg-white">
      <div className="mb-6">
        {/* Teks Judul Merah sesuai Figma */}
        <h1
          className="text-xl md:text-2xl font-semibold text-red-600 uppercase tracking-tight"
          style={{ fontFamily: "'Catalog', sans-serif" }}
        >
          WORK ORDER MANAGEMENT (SPK)
        </h1>
        <p className="text-slate-500 text-sm mt-4 max-w-4xl">
          An in-depth description of the work order management system, highlighting current
          projects, their statuses, deadlines, and the main team members involved.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="mb-0">
        <FilterBar />
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">{children}</div>
    </div>
  );
}
