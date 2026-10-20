"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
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
import { AccordionMenu } from "./accordion-menu";

export function MasterDataMenu({
  collapsed,
  isOpen,
  onToggle,
}: {
  collapsed: boolean;
  isOpen: boolean;
  onToggle: () => void;
}): React.JSX.Element {
  const pathname = usePathname();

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

  const items = [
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
  ] as const;

  return (
    <AccordionMenu
      icon={Database}
      label="Master Data"
      isActive={isMasterDataActive}
      collapsed={collapsed}
      isOpen={isOpen}
      onToggle={onToggle}
    >
      <ul className="flex flex-col ml-[42px] mt-1 mb-1 gap-1.5">
        {items.map(({ href, label, active, icon: Icon }) => (
          <li key={href} className="flex items-center text-sm">
            <Link
              href={href}
              className={`flex items-center gap-2 w-full py-1.5 transition-colors whitespace-nowrap ${
                active ? "text-primary font-bold" : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Icon
                className={`w-4 h-4 flex-shrink-0 ${active ? "text-primary" : "text-slate-400"}`}
              />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </AccordionMenu>
  );
}
