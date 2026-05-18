"use client";

import { useState } from "react";
import TopBar from "@/components/app-shell/topbar";
import Sidebar from "@/components/app-shell/sidebar";

type AppLayoutProps = {
  children: React.ReactNode;
};

export default function AppLayout({ children }: AppLayoutProps): React.JSX.Element {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const toggleSidebar = (): void => setSidebarCollapsed((prev) => !prev);

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-slate-50">
      <TopBar onMenuClick={toggleSidebar} />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar collapsed={sidebarCollapsed} />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
