"use client";

import type { JSX, ReactNode } from "react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { resolvePostLoginDestination, useAuth } from "@/hooks/use-auth";

const ROLE_SUPER_ADMIN = "super_admin";

export type SuperAdminGuardProps = {
  children: ReactNode;
};

export default function SuperAdminGuard({ children }: SuperAdminGuardProps): JSX.Element | null {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  const isForbidden = user !== null && user.role !== ROLE_SUPER_ADMIN;

  useEffect(() => {
    if (isLoading || !isForbidden || user === null) return;
    router.replace(resolvePostLoginDestination(user.role));
  }, [isLoading, isForbidden, user, router]);

  // Hold back the page until the silent refresh settles so a non-super_admin never sees
  // report content flash. A null user falls through: the API client already redirects
  // unauthenticated requests to login.
  if (isLoading || isForbidden) return null;

  return <>{children}</>;
}
