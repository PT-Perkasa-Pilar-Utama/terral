"use client";

import { usePathname } from "next/navigation";
import { UserCog } from "lucide-react";
import React, { useState, useEffect } from "react";
import { SidebarLink } from "./sidebar-link";
import { SidebarDivider } from "./sidebar-divider";
import { MasterDataMenu } from "./master-data-menu";
import { ReportingMenu } from "./reporting-menu";

export function AdminMenu({ collapsed }: { collapsed: boolean }): React.JSX.Element {
  const pathname = usePathname();

  const isUsersActive = pathname.startsWith("/master-data/users");
  const isMasterDataActive = !isUsersActive && pathname.startsWith("/master-data/");
  const isReportingActive = pathname.startsWith("/reporting/");

  // Single-open accordion state for top-level menus: opening one closes the other
  const [openTopMenu, setOpenTopMenu] = useState<"master-data" | "reporting" | null>(() => {
    if (isMasterDataActive) return "master-data";
    if (isReportingActive) return "reporting";
    return null;
  });

  useEffect(() => {
    if (isMasterDataActive) {
      setOpenTopMenu("master-data");
    } else if (isReportingActive) {
      setOpenTopMenu("reporting");
    }
  }, [isMasterDataActive, isReportingActive]);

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

      <MasterDataMenu
        collapsed={collapsed}
        isOpen={openTopMenu === "master-data"}
        onToggle={() => setOpenTopMenu((curr) => (curr === "master-data" ? null : "master-data"))}
      />

      <SidebarDivider />

      <ReportingMenu
        collapsed={collapsed}
        isOpen={openTopMenu === "reporting"}
        onToggle={() => setOpenTopMenu((curr) => (curr === "reporting" ? null : "reporting"))}
      />
    </>
  );
}
