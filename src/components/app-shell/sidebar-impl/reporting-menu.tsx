"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, ShoppingCart, Tags, Wallet, Truck, Package } from "lucide-react";
import React, { useState, useEffect } from "react";
import { AccordionMenu } from "./accordion-menu";

export function ReportingMenu({
  collapsed,
  isOpen,
  onToggle,
}: {
  collapsed: boolean;
  isOpen: boolean;
  onToggle: () => void;
}): React.JSX.Element {
  const pathname = usePathname();

  const isPurchaseHaulage = pathname.startsWith("/reporting/purchase-haulage");
  const isPurchaseMaterial = pathname.startsWith("/reporting/purchase-material");
  const isSaleHaulage = pathname.startsWith("/reporting/sale-haulage");
  const isSaleMaterial = pathname.startsWith("/reporting/sale-material");
  const isReportTravelAllowance = pathname.startsWith("/reporting/travel-allowance");

  const isPurchaseActive = isPurchaseHaulage || isPurchaseMaterial;
  const isSaleActive = isSaleHaulage || isSaleMaterial;
  const isReportingActive = isPurchaseActive || isSaleActive || isReportTravelAllowance;

  // Single-open accordion for reporting sub-categories
  const [openReportingSub, setOpenReportingSub] = useState<"purchase" | "sale" | null>(() => {
    if (isPurchaseActive) return "purchase";
    if (isSaleActive) return "sale";
    return null;
  });

  useEffect(() => {
    if (isPurchaseActive) {
      setOpenReportingSub("purchase");
    } else if (isSaleActive) {
      setOpenReportingSub("sale");
    }
  }, [isPurchaseActive, isSaleActive]);

  return (
    <AccordionMenu
      icon={BarChart3}
      label="Rekapitulasi"
      isActive={isReportingActive}
      collapsed={collapsed}
      isOpen={isOpen}
      onToggle={onToggle}
    >
      <ul className="flex flex-col ml-[42px] mt-1 mb-1 gap-1.5">
        {/* Sub-menu Pembelian */}
        <li>
          <AccordionMenu
            icon={ShoppingCart}
            label="Pembelian"
            isActive={isPurchaseActive}
            collapsed={collapsed}
            isSubMenu
            isOpen={openReportingSub === "purchase"}
            onToggle={() =>
              setOpenReportingSub((curr) => (curr === "purchase" ? null : "purchase"))
            }
          >
            <ul className="flex flex-col ml-5 mt-1 gap-1.5 border-l border-slate-200 pl-2.5">
              <li className="flex items-start text-sm">
                <Link
                  href="/reporting/purchase-haulage"
                  className={`flex items-start gap-2 w-full py-1.5 transition-colors ${
                    isPurchaseHaulage
                      ? "text-primary font-bold"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <Truck
                    className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
                      isPurchaseHaulage ? "text-primary" : "text-slate-400"
                    }`}
                  />
                  <span className="leading-snug">Jasa Angkut Eksternal</span>
                </Link>
              </li>
              <li className="flex items-center text-sm">
                <Link
                  href="/reporting/purchase-material"
                  className={`flex items-center gap-2 w-full py-1.5 transition-colors whitespace-nowrap ${
                    isPurchaseMaterial
                      ? "text-primary font-bold"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <Package
                    className={`w-4 h-4 flex-shrink-0 ${
                      isPurchaseMaterial ? "text-primary" : "text-slate-400"
                    }`}
                  />
                  Material
                </Link>
              </li>
            </ul>
          </AccordionMenu>
        </li>

        {/* Sub-menu Penjualan */}
        <li>
          <AccordionMenu
            icon={Tags}
            label="Penjualan"
            isActive={isSaleActive}
            collapsed={collapsed}
            isSubMenu
            isOpen={openReportingSub === "sale"}
            onToggle={() => setOpenReportingSub((curr) => (curr === "sale" ? null : "sale"))}
          >
            <ul className="flex flex-col ml-5 mt-1 gap-1.5 border-l border-slate-200 pl-2.5">
              <li className="flex items-center text-sm">
                <Link
                  href="/reporting/sale-haulage"
                  className={`flex items-center gap-2 w-full py-1.5 transition-colors whitespace-nowrap ${
                    isSaleHaulage ? "text-primary font-bold" : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <Truck
                    className={`w-4 h-4 flex-shrink-0 ${
                      isSaleHaulage ? "text-primary" : "text-slate-400"
                    }`}
                  />
                  Jasa Angkut
                </Link>
              </li>
              <li className="flex items-center text-sm">
                <Link
                  href="/reporting/sale-material"
                  className={`flex items-center gap-2 w-full py-1.5 transition-colors whitespace-nowrap ${
                    isSaleMaterial
                      ? "text-primary font-bold"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <Package
                    className={`w-4 h-4 flex-shrink-0 ${
                      isSaleMaterial ? "text-primary" : "text-slate-400"
                    }`}
                  />
                  Material
                </Link>
              </li>
            </ul>
          </AccordionMenu>
        </li>

        {/* Sub-menu Uang Jalan */}
        <li className="flex items-center text-sm">
          <Link
            href="/reporting/travel-allowance"
            className={`flex items-center gap-2 w-full py-1.5 transition-colors whitespace-nowrap ${
              isReportTravelAllowance
                ? "text-primary font-bold"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <Wallet
              className={`w-4 h-4 flex-shrink-0 ${
                isReportTravelAllowance ? "text-primary" : "text-slate-400"
              }`}
            />
            Uang Jalan
          </Link>
        </li>
      </ul>
    </AccordionMenu>
  );
}
