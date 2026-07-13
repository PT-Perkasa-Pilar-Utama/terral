"use client";

import type { JSX } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { HistorySection } from "./components/history-section";

export function VoucherHistoryMobileView(): JSX.Element {
  return (
    <div className="bg-slate-50 min-h-full lg:hidden">
      <div className="flex items-center gap-2 px-4 py-3 bg-white border-b border-gray-200">
        <Link href="/voucher-redemption" className="flex items-center gap-2 text-blue-700">
          <ArrowLeft size={20} />
          <span className="text-base font-bold uppercase">Pencairan Uang Jalan</span>
        </Link>
      </div>

      <div className="p-4">
        <HistorySection />
      </div>
    </div>
  );
}
