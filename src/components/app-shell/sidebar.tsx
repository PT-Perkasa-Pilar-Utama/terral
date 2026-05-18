"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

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

  const catalogFont = { fontFamily: "'Catalog', sans-serif" } as const;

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
          <WorkOrderIcon active={isWorkOrderActive} />
          {!collapsed && (
            <span className="text-sm whitespace-nowrap" style={catalogFont}>
              Work Order (SPK)
            </span>
          )}
        </div>

        {!collapsed && (
          <div className="flex flex-col ml-[38px] mt-1 gap-2.5" style={catalogFont}>
            <Link
              href="/work-orders/ongoing"
              className={`flex items-center gap-2 text-sm ${
                isOngoingActive ? "text-red-600 font-bold" : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <span className="text-[10px]">●</span> Ongoing
            </Link>
            <Link
              href="/work-orders/ready-to-process"
              className={`flex items-center gap-2 text-sm ${
                isReadyActive ? "text-red-600 font-bold" : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <span className="text-[10px]">●</span> Ready To Process
            </Link>
            <Link
              href="/work-orders/done"
              className={`flex items-center gap-2 text-sm ${
                isDoneActive ? "text-red-600 font-bold" : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <span className="text-[10px]">●</span> Done
            </Link>
          </div>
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
          <AuditIcon active={isAuditActive} />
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

// ─── icon sub-components ──────────────────────────────────────────────────────

type IconProps = { active: boolean };

function WorkOrderIcon({ active }: IconProps): React.JSX.Element {
  return (
    <svg
      className={`w-5 h-5 flex-shrink-0 ${active ? "text-red-600" : "text-slate-400"}`}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <rect
        x="2"
        y="7"
        width="20"
        height="14"
        rx="2"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
        d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"
      />
      <line
        x1="2"
        y1="13"
        x2="22"
        y2="13"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
      />
      <line
        x1="8"
        y1="13"
        x2="8"
        y2="17"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
      />
      <line
        x1="16"
        y1="13"
        x2="16"
        y2="17"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
      />
    </svg>
  );
}

function AuditIcon({ active }: IconProps): React.JSX.Element {
  return (
    <svg
      className={`w-5 h-5 flex-shrink-0 ${active ? "text-red-600" : "text-slate-400"}`}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
        d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
      />
    </svg>
  );
}
