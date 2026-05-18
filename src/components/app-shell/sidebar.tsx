"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BriefcaseBusiness, ShieldCheck } from "lucide-react";

export default function Sidebar(): React.JSX.Element {
  const pathname = usePathname();

  const isWorkOrderActive = pathname.startsWith("/work-orders");
  const isOngoingActive = pathname === "/work-orders/ongoing";
  const isReadyActive = pathname === "/work-orders/ready-to-process";
  const isDoneActive = pathname === "/work-orders/done";
  const isAuditActive = pathname.startsWith("/audit-trail");

  return (
    <aside className="w-64 flex-shrink-0 border-r border-[var(--color-divider,#e2e8f0)] bg-white flex flex-col h-full py-4 shadow-sm">
      <nav className="flex flex-col gap-1">
        <div
          className={`flex items-center gap-3 px-6 py-2.5 ${isWorkOrderActive ? "bg-red-50 text-red-600 font-semibold" : "text-slate-700"}`}
        >
          <BriefcaseBusiness
            className={`w-5 h-5 ${isWorkOrderActive ? "text-red-600" : "text-slate-400"}`}
          />
          <span className="text-sm">Work Order (SPK)</span>
        </div>

        <div className="flex flex-col ml-[3.25rem] mt-1 gap-3">
          <Link
            href="/work-orders/ongoing"
            className={`flex items-center gap-2 text-sm ${isOngoingActive ? "text-red-600 font-bold" : "text-slate-500 hover:text-slate-900"}`}
          >
            <span className="text-[10px]">⚫</span> Ongoing
          </Link>
          <Link
            href="/work-orders/ready-to-process"
            className={`flex items-center gap-2 text-sm ${isReadyActive ? "text-red-600 font-bold" : "text-slate-500 hover:text-slate-900"}`}
          >
            <span className="text-[10px]">⚫</span> Ready To Process
          </Link>
          <Link
            href="/work-orders/done"
            className={`flex items-center gap-2 text-sm ${isDoneActive ? "text-red-600 font-bold" : "text-slate-500 hover:text-slate-900"}`}
          >
            <span className="text-[10px]">⚫</span> Done
          </Link>
        </div>

        <div className="my-4 mx-6 border-t border-[var(--color-divider,#e2e8f0)]" />

        <Link
          href="/audit-trail"
          className={`flex items-center gap-3 px-6 py-2.5 ${isAuditActive ? "bg-red-50 text-red-600 font-semibold" : "text-slate-700 hover:bg-slate-50"}`}
        >
          <ShieldCheck className={`w-5 h-5 ${isAuditActive ? "text-red-600" : "text-slate-400"}`} />
          <span className="text-sm">Audit Trail</span>
        </Link>
      </nav>
    </aside>
  );
}
