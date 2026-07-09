"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BriefcaseBusiness,
  ShieldCheck,
  UserCog,
  Database,
  BookUser,
  Package,
  MapPin,
  Receipt,
  Truck,
  Car,
  IdCard,
  SlidersHorizontal,
} from "lucide-react";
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
      <span
        className={`text-sm whitespace-nowrap transition-all duration-200 overflow-hidden ${
          collapsed ? "opacity-0 w-0" : "opacity-100 w-full"
        }`}
      >
        {label}
      </span>
    </Link>
  );
}

function SidebarDivider() {
  return <div className="my-1 mx-5 border-t border-divider border-gray-200" />;
}

import { useWorkOrderSidebar } from "@/contexts/work-order-sidebar-context";

export default function Sidebar({ collapsed = false }: SidebarProps): React.JSX.Element {
  const pathname = usePathname();
  const { user } = useAuth();
  const { activeStatus } = useWorkOrderSidebar();

  const isSuperAdmin = user?.role === "super_admin";

  const isWorkOrderActive = pathname.startsWith("/work-orders");

  const isOngoingActive = pathname.startsWith("/work-orders/ongoing") || activeStatus === "ongoing";
  const isReadyActive =
    pathname.startsWith("/work-orders/ready-to-process") || activeStatus === "ready_to_process";
  const isDoneActive = pathname.startsWith("/work-orders/done") || activeStatus === "done";

  const isAuditActive = pathname.startsWith("/audit");

  const isUsersActive = pathname.startsWith("/master-data/users");
  const isCustomersActive = pathname.startsWith("/master-data/customers");
  const isMaterialsActive = pathname.startsWith("/master-data/materials");
  const isLocationsActive = pathname.startsWith("/master-data/locations");
  const isAllowancesActive = pathname.startsWith("/master-data/travel-allowance-rates");
  const isSuppliersActive = pathname.startsWith("/master-data/suppliers");
  const isVehiclesActive = pathname.startsWith("/master-data/vehicles");
  const isDriversActive = pathname.startsWith("/master-data/drivers");
  const isCategoriesActive = pathname.startsWith("/master-data/categories");

  const isMasterDataActive =
    isCustomersActive ||
    isMaterialsActive ||
    isLocationsActive ||
    isAllowancesActive ||
    isSuppliersActive ||
    isVehiclesActive ||
    isDriversActive ||
    isCategoriesActive;

  return (
    <aside
      className={`
        flex-shrink-0 flex flex-col h-full py-3 
        border-divider border-gray-200 bg-white shadow-sm
        transition-all duration-200
        absolute md:relative z-40
        ${collapsed ? "w-0 md:w-16 border-r-0 md:border-r opacity-0 md:opacity-100 -translate-x-full md:translate-x-0" : "w-[250px] border-r opacity-100 translate-x-0"}
        overflow-y-auto overflow-x-hidden
        [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]
      `}
    >
      <nav className="flex flex-col gap-0.5">
        <Link
          href="/work-orders/ongoing"
          className={`
            flex items-center gap-3 mx-2 px-4 py-3 rounded-md transition-colors
            ${isWorkOrderActive ? "bg-red-50 text-red-600" : "text-slate-700 hover:bg-slate-50"}
          `}
        >
          <BriefcaseBusiness
            className={`w-5 h-5 flex-shrink-0 ${isWorkOrderActive ? "text-red-600" : "text-slate-400"}`}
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
            collapsed ? "max-h-0 opacity-0 my-0 gap-0" : "max-h-[200px] opacity-100 mt-1 mb-1 gap-3"
          }`}
        >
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
              <span
                className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                  active ? "bg-red-500" : "bg-slate-400"
                }`}
              />
              <Link
                href={href}
                className={
                  active
                    ? "text-red-600 font-bold whitespace-nowrap"
                    : "text-slate-500 hover:text-slate-900 whitespace-nowrap"
                }
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>

        <SidebarDivider />

        <SidebarLink
          href="/audit"
          icon={ShieldCheck}
          label="Audit Trail"
          isActive={isAuditActive}
          collapsed={collapsed}
        />

        {isSuperAdmin && (
          <>
            <SidebarDivider />

            <SidebarLink
              href="/master-data/users"
              icon={UserCog}
              label="Manajemen User"
              isActive={isUsersActive}
              collapsed={collapsed}
            />

            <SidebarDivider />

            <Link
              href="/master-data/customers"
              className={`
                flex items-center gap-3 mx-2 px-4 py-3 rounded-md transition-colors
                ${isMasterDataActive ? "bg-red-50 text-red-600" : "text-slate-700 hover:bg-slate-50"}
              `}
            >
              <Database
                className={`w-5 h-5 flex-shrink-0 ${isMasterDataActive ? "text-red-600" : "text-slate-400"}`}
              />
              <span
                className={`text-sm whitespace-nowrap transition-all duration-200 overflow-hidden ${
                  isMasterDataActive ? "font-semibold" : "font-medium"
                } ${collapsed ? "opacity-0 w-0" : "opacity-100 w-full"}`}
              >
                Master Data
              </span>
            </Link>

            <ul
              className={`flex flex-col ml-[42px] transition-all duration-200 overflow-hidden ${
                collapsed
                  ? "max-h-0 opacity-0 my-0 gap-0"
                  : "max-h-[500px] opacity-100 mt-1 mb-1 gap-1.5"
              }`}
            >
              {(
                [
                  {
                    href: "/master-data/customers",
                    label: "Data Pelanggan",
                    active: isCustomersActive,
                    icon: BookUser,
                  },
                  {
                    href: "/master-data/materials",
                    label: "Data Barang Dan Jasa",
                    active: isMaterialsActive,
                    icon: Package,
                  },
                  {
                    href: "/master-data/locations",
                    label: "Data Lokasi",
                    active: isLocationsActive,
                    icon: MapPin,
                  },
                  {
                    href: "/master-data/travel-allowance-rates",
                    label: "Data Uang Jalan",
                    active: isAllowancesActive,
                    icon: Receipt,
                  },
                  {
                    href: "/master-data/suppliers",
                    label: "Data Pemasok",
                    active: isSuppliersActive,
                    icon: Truck,
                  },
                  {
                    href: "/master-data/vehicles",
                    label: "Data Kendaraan",
                    active: isVehiclesActive,
                    icon: Car,
                  },
                  {
                    href: "/master-data/drivers",
                    label: "Data Sopir",
                    active: isDriversActive,
                    icon: IdCard,
                  },
                  {
                    href: "/master-data/categories",
                    label: "Manajemen Kategori",
                    active: isCategoriesActive,
                    icon: SlidersHorizontal,
                  },
                ] as const
              ).map(({ href, label, active, icon: Icon }) => (
                <li key={href} className="flex items-center text-sm">
                  <Link
                    href={href}
                    className={`
                      flex items-center gap-2 w-full py-1.5 transition-colors whitespace-nowrap
                      ${active ? "text-red-600 font-bold" : "text-slate-500 hover:text-slate-900"}
                    `}
                  >
                    <Icon
                      className={`w-4 h-4 flex-shrink-0 ${active ? "text-red-600" : "text-slate-400"}`}
                    />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </nav>
    </aside>
  );
}
