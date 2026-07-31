"use client";

import { useState, useEffect } from "react";
import TopBar from "@/components/app-shell/topbar";
import Sidebar from "@/components/app-shell/sidebar";
import { AuthGuard } from "@/components/auth/auth-guard";

type AppLayoutProps = {
  children: React.ReactNode;
};

import { WorkOrderSidebarProvider } from "@/contexts/work-order-sidebar-context";

export default function AppLayout({ children }: AppLayoutProps): React.JSX.Element {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setSidebarCollapsed(true);
      } else {
        setSidebarCollapsed(false);
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const toggleSidebar = (): void => setSidebarCollapsed((prev) => !prev);

  return (
    <AuthGuard>
      <WorkOrderSidebarProvider>
        <div className="flex flex-col h-screen overflow-hidden bg-slate-50">
          <TopBar sidebarOpen={!sidebarCollapsed} onMenuClick={toggleSidebar} />
          <div className="flex flex-1 overflow-hidden relative">
            {/* Backdrop overlay for mobile */}
            {!sidebarCollapsed && (
              <div
                className="absolute inset-0 bg-slate-900/20 z-30 md:hidden"
                onClick={() => setSidebarCollapsed(true)}
              />
            )}
            <Sidebar collapsed={sidebarCollapsed} onCloseAction={() => setSidebarCollapsed(true)} />
            <main className="flex-1 overflow-y-auto">{children}</main>
          </div>
        </div>
      </WorkOrderSidebarProvider>
    </AuthGuard>
  );
}
