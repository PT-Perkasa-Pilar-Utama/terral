import Link from "next/link";
import { usePathname } from "next/navigation";
import {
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
import React from "react";
import { SidebarLink } from "./sidebar-link";
import { SidebarDivider } from "./sidebar-divider";

export function AdminMenu({ collapsed }: { collapsed: boolean }): React.JSX.Element {
  const pathname = usePathname();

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
          ${isMasterDataActive ? "bg-primary/10 text-primary" : "text-slate-700 hover:bg-slate-50"}
        `}
      >
        <Database
          className={`w-5 h-5 flex-shrink-0 ${isMasterDataActive ? "text-primary" : "text-slate-400"}`}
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
          collapsed ? "max-h-0 opacity-0 my-0 gap-0" : "max-h-[500px] opacity-100 mt-1 mb-1 gap-1.5"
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
                ${active ? "text-primary font-bold" : "text-slate-500 hover:text-slate-900"}
              `}
            >
              <Icon
                className={`w-4 h-4 flex-shrink-0 ${active ? "text-primary" : "text-slate-400"}`}
              />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
