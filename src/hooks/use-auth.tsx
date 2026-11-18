"use client";

import type { ReactNode } from "react";
import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, setAccessToken } from "../lib/api-client";
import { redirectToLogin } from "../lib/api-client-refresh";
import { clearAllDraftsFor } from "../lib/local-draft";
import { clearAllNotificationsFor } from "../lib/local-notifications";

export type AuthUser = {
  id: string;
  name: string;
  username: string;
  role: string;
};

type AuthContextType = {
  user: AuthUser | null;
  isLoading: boolean;
  login: (token: string, userData: AuthUser) => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ROLE_CASHIER = "cashier";
const DEFAULT_DESTINATION = "/work-orders/ongoing";
const CASHIER_DESTINATION = "/voucher-redemption";
function sanitiseReturnTo(raw: string): string | null {
  if (!raw.startsWith("/")) return null;
  if (raw.startsWith("//")) return null;
  return raw;
}
export function resolvePostLoginDestination(role: string): string {
  const search = typeof window !== "undefined" ? window.location.search : "";
  const params = new URLSearchParams(search);
  const sanitised = sanitiseReturnTo(params.get("returnTo") ?? "");
  if (sanitised !== null) return sanitised;
  return role === ROLE_CASHIER ? CASHIER_DESTINATION : DEFAULT_DESTINATION;
}

export function AuthProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const router = useRouter();

  // 1. SILENT REFRESH: Berjalan sekali saat aplikasi dimuat/refresh
  useEffect(() => {
    let isMounted = true;

    const initAuth = async () => {
      try {
        const response = await apiFetch<{
          access_token: string;
          expires_in: number;
          user: AuthUser;
        }>("/auth/refresh", {
          method: "POST",
        });

        if (!isMounted) return;

        if (response.ok && response.data) {
          setAccessToken(response.data.access_token);
          setUser(response.data.user);
        } else {
          setAccessToken(null);
          setUser(null);
          if (!response.ok && response.error.code === "SESSION_REVOKED") {
            redirectToLogin("SESSION_REVOKED");
          }
        }
      } catch {
        if (!isMounted) return;
        setAccessToken(null);
        setUser(null);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    initAuth();

    return () => {
      isMounted = false;
    };
  }, []);

  // Login: navigate to returnTo if present, otherwise the role's default destination.
  const login = useCallback(
    (token: string, userData: AuthUser) => {
      setAccessToken(token);
      setUser(userData);
      router.replace(resolvePostLoginDestination(userData.role));
    },
    [router],
  );

  // 3. FUNGSI LOGOUT
  const logout = useCallback(async () => {
    if (user) {
      clearAllDraftsFor(user.id);
      clearAllNotificationsFor(user.id);
    }

    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch (error) {
      console.error("Logout API failed", error);
    } finally {
      setAccessToken(null);
      setUser(null);
      router.push("/login");
    }
  }, [user, router]);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Hook pembungkus agar komponen lain tidak perlu impor useContext
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
