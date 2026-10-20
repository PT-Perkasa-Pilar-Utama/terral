"use client";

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
  BarChart3,
  ChevronDown,
  ShoppingCart,
  Tags,
  Wallet,
} from "lucide-react";
import React, { useState, useEffect } from "react";
import { SidebarLink } from "./sidebar-link";
import { SidebarDivider } from "./sidebar-divider";

function AccordionMenu({
  icon: Icon,
  label,
  isActive,
  collapsed,
  children,
  defaultOpen = false,
}: {
  icon: React.ElementType;
  label: string;
  isActive: boolean;
  collapsed: boolean;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen || isActive);

  useEffect(() => {
    if (isActive) setIsOpen(true);
  }, [isActive]);

  return (
    <div className="flex flex-col">
      <button
        onClick={(e) => {
          e.preventDefault();
          setIsOpen(!isOpen);
        }}
        className={`
          flex items-center justify-between mx-2 px-4 py-3 rounded-md transition-colors w-[calc(100%-1rem)] cursor-pointer
          ${isActive ? "bg-primary/10 text-primary" : "text-slate-700 hover:bg-slate-50"}
        `}
      >
        <div className="flex items-center gap-3">
          <Icon
            className={`w-5 h-5 flex-shrink-0 ${isActive ? "text-primary" : "text-slate-400"}`}
          />
          <span
            className={`text-sm whitespace-nowrap transition-all duration-200 overflow-hidden ${
              isActive ? "font-semibold" : "font-medium"
            } ${collapsed ? "opacity-0 w-0" : "opacity-100 w-full text-left"}`}
          >
            {label}
          </span>
        </div>
        {!collapsed && (
          <ChevronDown
            className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        )}
      </button>
      <div
        className={`transition-all duration-200 overflow-hidden ${
          collapsed || !isOpen ? "max-h-0 opacity-0" : "max-h-[800px] opacity-100"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

export function AdminMenu({ collapsed }: { collapsed: boolean }): React.JSX.Element {
  const pathname = usePathname();

  // --- Master Data Active States ---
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

  // --- Reporting Active States ---
  const isPurchaseHaulage = pathname.startsWith("/reporting/purchase-haulage");
  const isPurchaseMaterial = pathname.startsWith("/reporting/purchase-material");
  const isSaleHaulage = pathname.startsWith("/reporting/sale-haulage");
  const isSaleMaterial = pathname.startsWith("/reporting/sale-material");
  const isReportTravelAllowance = pathname.startsWith("/reporting/travel-allowance");

  const isPurchaseActive = isPurchaseHaulage || isPurchaseMaterial;
  const isSaleActive = isSaleHaulage || isSaleMaterial;

  const isReportingActive = isPurchaseActive || isSaleActive || isReportTravelAllowance;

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

      {/* MASTER DATA ACCORDION */}
      <AccordionMenu
        icon={Database}
        label="Master Data"
        isActive={isMasterDataActive}
        collapsed={collapsed}
      >
        <ul className="flex flex-col ml-[42px] mt-1 mb-1 gap-1.5">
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
                className={`flex items-center gap-2 w-full py-1.5 transition-colors whitespace-nowrap ${active ? "text-primary font-bold" : "text-slate-500 hover:text-slate-900"}`}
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

      <SidebarDivider />

      {/* REPORTING ACCORDION */}
      <AccordionMenu
        icon={BarChart3}
        label="Rekapitulasi"
        isActive={isReportingActive}
        collapsed={collapsed}
      >
        <ul className="flex flex-col ml-[28px] mt-1 mb-1 gap-1">
          <li>
            <AccordionMenu
              icon={ShoppingCart}
              label="Rekapitulasi Pembelian"
              isActive={isPurchaseActive}
              collapsed={collapsed}
            >
              <ul className="flex flex-col ml-[28px] mt-1 gap-1.5 border-l border-slate-200 pl-3">
                <li className="flex items-center text-sm">
                  <Link
                    href="/reporting/purchase-haulage"
                    className={`w-full py-1.5 transition-colors ${isPurchaseHaulage ? "text-primary font-bold" : "text-slate-500 hover:text-slate-900"}`}
                  >
                    Rekapitulasi Pembelian Jasa Angkut Kendaraan Eksternal
                  </Link>
                </li>
                <li className="flex items-center text-sm">
                  <Link
                    href="/reporting/purchase-material"
                    className={`w-full py-1.5 transition-colors ${isPurchaseMaterial ? "text-primary font-bold" : "text-slate-500 hover:text-slate-900"}`}
                  >
                    Rekapitulasi Pembelian Material
                  </Link>
                </li>
              </ul>
            </AccordionMenu>
          </li>

          <li>
            <AccordionMenu
              icon={Tags}
              label="Rekapitulasi Penjualan"
              isActive={isSaleActive}
              collapsed={collapsed}
            >
              <ul className="flex flex-col ml-[28px] mt-1 gap-1.5 border-l border-slate-200 pl-3">
                <li className="flex items-center text-sm">
                  <Link
                    href="/reporting/sale-haulage"
                    className={`w-full py-1.5 transition-colors ${isSaleHaulage ? "text-primary font-bold" : "text-slate-500 hover:text-slate-900"}`}
                  >
                    Rekapitulasi Penjualan Jasa Angkut
                  </Link>
                </li>
                <li className="flex items-center text-sm">
                  <Link
                    href="/reporting/sale-material"
                    className={`w-full py-1.5 transition-colors ${isSaleMaterial ? "text-primary font-bold" : "text-slate-500 hover:text-slate-900"}`}
                  >
                    Rekapitulasi Penjualan Material
                  </Link>
                </li>
              </ul>
            </AccordionMenu>
          </li>

          <li className="mt-1">
            <Link
              href="/reporting/travel-allowance"
              className={`flex items-center gap-3 px-4 py-2 rounded-md transition-colors w-[calc(100%-1rem)] ${isReportTravelAllowance ? "bg-primary/10 text-primary font-semibold" : "text-slate-700 hover:bg-slate-50 font-medium"}`}
            >
              <Wallet
                className={`w-5 h-5 flex-shrink-0 ${isReportTravelAllowance ? "text-primary" : "text-slate-400"}`}
              />
              <span className="text-sm whitespace-nowrap">Rekapitulasi Uang Jalan</span>
            </Link>
          </li>
        </ul>
      </AccordionMenu>
    </>
  );
}
