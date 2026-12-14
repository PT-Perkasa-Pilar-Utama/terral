"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BriefcaseBusiness, ShieldCheck, Ticket } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useWorkOrderSidebar } from "@/contexts/work-order-sidebar-context";

import { SidebarLink } from "./sidebar-impl/sidebar-link";
import { SidebarDivider } from "./sidebar-impl/sidebar-divider";
import { AdminMenu } from "./sidebar-impl/admin-menu";
import { useSummaryCounts } from "./sidebar-impl/use-summary-counts";
import { CountBadge } from "./sidebar-impl/count-badge";
type SidebarProps = {
  collapsed?: boolean;
  onCloseAction?: () => void;
};

export default function Sidebar({
  collapsed = false,
  onCloseAction,
}: SidebarProps): React.JSX.Element {
  const pathname = usePathname();
  const { user } = useAuth();
  const { activeStatus, registerCountsRefresh, refetchActiveList, syncActiveList } =
    useWorkOrderSidebar();

  const isSuperAdmin = user?.role === "super_admin";
  const isCashier = user?.role === "cashier";

  // Cashier has no access to work-order endpoints, so never request counts for it.
  const { counts, refresh: refreshCounts } = useSummaryCounts(
    !isCashier && Boolean(user),
    pathname,
    syncActiveList,
  );

  useEffect(
    () => registerCountsRefresh(() => void refreshCounts()),
    [registerCountsRefresh, refreshCounts],
  );

  const isWorkOrderActive = pathname.startsWith("/work-orders");

  const isOngoingActive = pathname.startsWith("/work-orders/ongoing") || activeStatus === "ongoing";
  const isReadyActive =
    pathname.startsWith("/work-orders/ready-to-process") || activeStatus === "ready_to_process";
  const isDoneActive = pathname.startsWith("/work-orders/done") || activeStatus === "done";

  const isAuditActive = pathname.startsWith("/audit");
  const isRedemptionsActive = pathname.startsWith("/voucher-redemption");

  const handleNavClick = (e: React.MouseEvent) => {
    if (window.innerWidth < 768 && !collapsed) {
      const target = e.target as HTMLElement;
      if (target.closest("a")) {
        onCloseAction?.();
      }
    }
  };

  // Clicking the active route does not change pathname, so nothing re-fetches on its own.
  const handleWorkOrderLinkClick = (href: string): void => {
    if (pathname !== href) return;
    void refreshCounts();
    refetchActiveList();
  };

  return (
    <aside
      className={`
        flex-shrink-0 flex flex-col h-full py-3 
        border-divider border-gray-200 bg-white shadow-sm
        transition-all duration-200
        absolute md:relative z-40
        ${collapsed ? "w-0 md:w-16 border-r-0 md:border-r opacity-0 md:opacity-100 -translate-x-full md:translate-x-0" : "w-[260px] border-r opacity-100 translate-x-0"}
        overflow-y-auto overflow-x-hidden
        [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]
      `}
    >
      <nav className="flex flex-col gap-0.5" onClick={handleNavClick}>
        {isCashier && (
          <Link
            href="/voucher-redemption"
            className={`
              flex items-center gap-3 mx-2 px-4 py-3 rounded-md transition-colors
              ${isRedemptionsActive ? "bg-primary/10 text-primary" : "text-slate-700 hover:bg-slate-50"}
            `}
          >
            <Ticket
              className={`w-5 h-5 flex-shrink-0 ${isRedemptionsActive ? "text-primary" : "text-slate-400"}`}
            />
            <span
              className={`text-sm whitespace-nowrap transition-all duration-200 overflow-hidden ${
                isRedemptionsActive ? "font-semibold" : "font-medium"
              } ${collapsed ? "opacity-0 w-0" : "opacity-100 w-full"}`}
            >
              Pencairan Uang Jalan
            </span>
          </Link>
        )}

        {!isCashier && (
          <>
            <Link
              href="/work-orders/ongoing"
              className={`
                flex items-center gap-3 mx-2 px-4 py-3 rounded-md transition-colors
                ${isWorkOrderActive ? "bg-primary/10 text-primary" : "text-slate-700 hover:bg-slate-50"}
              `}
            >
              <BriefcaseBusiness
                className={`w-5 h-5 flex-shrink-0 ${isWorkOrderActive ? "text-primary" : "text-slate-400"}`}
              />
              <span
                className={`text-sm whitespace-nowrap transition-all duration-200 overflow-hidden ${
                  isWorkOrderActive ? "font-semibold" : "font-medium"
                } ${collapsed ? "opacity-0 w-0" : "opacity-100 w-full"}`}
              >
                Work Order (SPK)
              </span>
            </Link>

            <ul
              className={`flex flex-col ml-[52px] transition-all duration-200 overflow-hidden ${
                collapsed
                  ? "max-h-0 opacity-0 my-0 gap-0"
                  : "max-h-[200px] opacity-100 mt-1 mb-1 gap-3"
              }`}
            >
              {(
                [
                  {
                    href: "/work-orders/ongoing",
                    label: "Ongoing",
                    active: isOngoingActive,
                    count: counts?.ongoing,
                  },
                  {
                    href: "/work-orders/ready-to-process",
                    label: "Ready To Process",
                    active: isReadyActive,
                    count: counts?.ready_to_process,
                  },
                  {
                    href: "/work-orders/done",
                    label: "Done",
                    active: isDoneActive,
                    count: undefined,
                  },
                ] as const
              ).map(({ href, label, active, count }) => (
                <li key={href} className="flex items-center gap-2 pr-4 text-sm">
                  <span
                    className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                      active ? "bg-primary" : "bg-slate-400"
                    }`}
                  />
                  <Link
                    href={href}
                    onClick={() => handleWorkOrderLinkClick(href)}
                    className={`inline-flex items-center gap-2 whitespace-nowrap ${
                      active ? "text-primary font-bold" : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    {label}
                    <CountBadge count={count} active={active} />
                  </Link>
                </li>
              ))}
            </ul>
            {isSuperAdmin && (
              <>
                <SidebarDivider />
                <SidebarLink
                  href="/audit"
                  icon={ShieldCheck}
                  label="Audit Trail"
                  isActive={isAuditActive}
                  collapsed={collapsed}
                />
                <AdminMenu collapsed={collapsed} />
              </>
            )}
          </>
        )}
      </nav>
    </aside>
  );
}
