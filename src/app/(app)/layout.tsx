"use client";

import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import TopBar from "@/components/app-shell/topbar";
import Sidebar from "@/components/app-shell/sidebar";
import { AuthGuard } from "@/components/auth/auth-guard";
import { useAuth } from "@/hooks/use-auth";

type AppLayoutProps = {
  children: React.ReactNode;
};

import { WorkOrderSidebarProvider } from "@/contexts/work-order-sidebar-context";

export default function AppLayout({ children }: AppLayoutProps): React.JSX.Element {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading } = useAuth();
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

  useEffect(() => {
    if (!isLoading && user && pathname.startsWith("/reporting") && user.role !== "super_admin") {
      router.replace("/work-orders/ongoing");
    }
  }, [pathname, user, isLoading, router]);

  const toggleSidebar = (): void => setSidebarCollapsed((prev) => !prev);

  const isUnauthorizedReporting =
    pathname.startsWith("/reporting") && user && user.role !== "super_admin";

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
            <main className="flex-1 overflow-y-auto">
              {isUnauthorizedReporting ? (
                <div className="flex h-full items-center justify-center text-slate-500 font-medium">
                  Mengalihkan... Anda tidak memiliki akses ke halaman ini.
                </div>
              ) : (
                children
              )}
            </main>
          </div>
        </div>
      </WorkOrderSidebarProvider>
    </AuthGuard>
  );
}
