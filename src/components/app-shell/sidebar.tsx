"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BriefcaseBusiness, ShieldCheck } from "lucide-react";

type SidebarProps = {
  collapsed?: boolean;
};

export default function Sidebar({ collapsed = false }: SidebarProps): React.JSX.Element {
  const pathname = usePathname();

  const isWorkOrderActive = pathname.startsWith("/work-orders");
  const isOngoingActive = pathname === "/work-orders/ongoing";
  const isReadyActive = pathname === "/work-orders/ready-to-process";
  const isDoneActive = pathname === "/work-orders/done";
  const isAuditActive = pathname.startsWith("/audit-trail");
  const catalogFont: React.CSSProperties = { fontFamily: "'Catalog', sans-serif" };

  return (
    <aside
      className={`
        flex-shrink-0 border-r border-slate-200 bg-white
        flex flex-col h-full py-3 transition-all duration-200 overflow-hidden
        ${collapsed ? "w-[52px]" : "w-[240px]"}
      `}
    >
      <nav className="flex flex-col gap-1">
        {/* Work Order (SPK) */}
        <div
          className={`flex items-center gap-2.5 px-3 py-2 ${
            isWorkOrderActive ? "bg-red-50 text-red-600 font-semibold" : "text-slate-700"
          }`}
        >
          <BriefcaseBusiness
            className={`w-5 h-5 flex-shrink-0 ${isWorkOrderActive ? "text-red-600" : "text-slate-400"}`}
          />
          {!collapsed && (
            <span className="text-sm whitespace-nowrap" style={catalogFont}>
              Work Order (SPK)
            </span>
          )}
        </div>

        {!collapsed && (
          <ul
            className="flex flex-col ml-[38px] mt-1 gap-2.5 list-disc list-inside"
            style={catalogFont}
          >
            <li className="text-sm">
              <Link
                href="/work-orders/ongoing"
                className={
                  isOngoingActive ? "text-red-600 font-bold" : "text-slate-500 hover:text-slate-900"
                }
              >
                Ongoing
              </Link>
            </li>
            <li className="text-sm">
              <Link
                href="/work-orders/ready-to-process"
                className={
                  isReadyActive ? "text-red-600 font-bold" : "text-slate-500 hover:text-slate-900"
                }
              >
                Ready To Process
              </Link>
            </li>
            <li className="text-sm">
              <Link
                href="/work-orders/done"
                className={
                  isDoneActive ? "text-red-600 font-bold" : "text-slate-500 hover:text-slate-900"
                }
              >
                Done
              </Link>
            </li>
          </ul>
        )}

        <div className="my-3 mx-3 border-t border-slate-200" />

        {/* Audit Trail */}
        <Link
          href="/audit-trail"
          className={`flex items-center gap-2.5 px-3 py-2 ${
            isAuditActive
              ? "bg-red-50 text-red-600 font-semibold"
              : "text-slate-700 hover:bg-slate-50"
          }`}
        >
          <ShieldCheck
            className={`w-5 h-5 flex-shrink-0 ${isAuditActive ? "text-red-600" : "text-slate-400"}`}
          />
          {!collapsed && (
            <span className="text-sm whitespace-nowrap" style={catalogFont}>
              Audit Trail
            </span>
          )}
        </Link>
      </nav>
    </aside>
  );
}
