"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BriefcaseBusiness, ShieldCheck, BookUser } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

type SidebarProps = {
  collapsed?: boolean;
};

function SidebarLink({
  href,
  icon: Icon,
  label,
  isActive,
  collapsed,
}: {
  href: string;
  icon: React.ElementType;
  label: string;
  isActive: boolean;
  collapsed: boolean;
}) {
  return (
    <Link
      href={href}
      className={`
        flex items-center gap-3 mx-2 px-4 py-3 rounded-md transition-colors
        ${isActive ? "bg-red-50 text-red-600 font-semibold" : "text-slate-700 hover:bg-slate-50 font-medium"}
      `}
    >
      <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? "text-red-600" : "text-slate-400"}`} />
      {!collapsed && <span className="text-sm whitespace-nowrap">{label}</span>}
    </Link>
  );
}

function SidebarDivider() {
  return <div className="my-3 mx-5 border-t border-divider border-gray-200" />;
}

export default function Sidebar({ collapsed = false }: SidebarProps): React.JSX.Element {
  const pathname = usePathname();
  const { user } = useAuth();

  const isSuperAdmin = user?.role === "super_admin";

  // Parent is active whenever any /work-orders/* route is open
  const isWorkOrderActive = pathname.startsWith("/work-orders");

  // Sub-item active states — exact match so only one is highlighted at a time
  const isOngoingActive = pathname === "/work-orders/ongoing";
  const isReadyActive = pathname === "/work-orders/ready-to-process";
  const isDoneActive = pathname === "/work-orders/done";

  // Master Data logic
  const isCustomersActive = pathname.startsWith("/master-data/customers");

  const isAuditActive = pathname.startsWith("/audit");

  return (
    <aside
      className={`
        flex-shrink-0 flex flex-col h-full py-3 
        border-r border-divider border-gray-200 bg-white shadow-sm
        transition-[width] duration-200
        ${collapsed ? "w-16" : "w-[290px]"}
      `}
    >
      <nav className="flex flex-col gap-0.5">
        {/* ── Work Order (SPK) — parent ── */}
        <div
          className={`
            flex items-center gap-3 mx-2 px-4 py-3 rounded-md
            ${isWorkOrderActive ? "bg-red-50 text-red-600" : "text-slate-700 hover:bg-slate-50"}
          `}
        >
          <BriefcaseBusiness
            className={`w-5 h-5 flex-shrink-0 ${isWorkOrderActive ? "text-red-600" : "text-slate-400"}`}
          />
          {!collapsed && (
            <span
              className={`text-sm whitespace-nowrap ${isWorkOrderActive ? "font-semibold" : "font-medium"}`}
            >
              Work Order (SPK)
            </span>
          )}
        </div>

        {/* ── Sub-items ── */}
        {!collapsed && (
          <ul className="flex flex-col mt-1 mb-1 ml-[52px] gap-3">
            {(
              [
                { href: "/work-orders/ongoing", label: "Ongoing", active: isOngoingActive },
                {
                  href: "/work-orders/ready-to-process",
                  label: "Ready To Process",
                  active: isReadyActive,
                },
                { href: "/work-orders/done", label: "Done", active: isDoneActive },
              ] as const
            ).map(({ href, label, active }) => (
              <li key={href} className="flex items-center gap-2 text-sm">
                {/* Bullet dot — red when active, slate otherwise */}
                <span
                  className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                    active ? "bg-red-500" : "bg-slate-400"
                  }`}
                />
                <Link
                  href={href}
                  className={
                    active ? "text-red-600 font-bold" : "text-slate-500 hover:text-slate-900"
                  }
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        )}

        <SidebarDivider />

        {/* ── Audit Trail ── */}
        <SidebarLink
          href="/audit"
          icon={ShieldCheck}
          label="Audit Trail"
          isActive={isAuditActive}
          collapsed={collapsed}
        />

        <SidebarDivider />

        {isSuperAdmin && (
          <SidebarLink
            href="/master-data/customers"
            icon={BookUser}
            label="Data Pelanggan"
            isActive={isCustomersActive}
            collapsed={collapsed}
          />
        )}
      </nav>
    </aside>
  );
}
