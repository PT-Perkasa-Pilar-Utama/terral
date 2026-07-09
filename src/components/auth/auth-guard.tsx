"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";

const ROLE_WHITELIST: Record<string, string[]> = {
  "/work-orders": ["fieldman_1", "fieldman_2", "super_admin"],
  "/audit-trail": ["fieldman_1", "fieldman_2", "super_admin"],
  "/master-data": ["super_admin"],
  "/users": ["super_admin"],
  "/voucher-redemption": ["cashier"],
};

function getUserRole(userObj: unknown): string | null {
  if (typeof userObj === "object" && userObj !== null && "role" in userObj) {
    return String(userObj.role);
  }
  return null;
}

export function AuthGuard({ children }: { children: React.ReactNode }): React.JSX.Element | null {
  const { user, isLoading } = useAuth();
  const [isMounted, setIsMounted] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isMounted || isLoading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    const basePath = `/${pathname.split("/")[1]}`;
    const allowedRoles = ROLE_WHITELIST[basePath];
    const currentRole = getUserRole(user);

    if (allowedRoles && (!currentRole || !allowedRoles.includes(currentRole))) {
      if (currentRole === "cashier") {
        router.replace("/voucher-redemption");
      } else {
        router.replace("/work-orders/ongoing");
      }
    }
  }, [user, isLoading, isMounted, pathname, router]);

  if (!isMounted || isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-red-600" />
      </div>
    );
  }

  if (!user) return null;

  return <>{children}</>;
}
