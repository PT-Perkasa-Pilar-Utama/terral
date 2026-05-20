"use client";

import type { ReactNode } from "react";
import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, setAccessToken } from "../lib/api-client";
import { clearAllDraftsFor } from "../lib/local-draft";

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

export function AuthProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const router = useRouter();

  // 1. SILENT REFRESH: Berjalan sekali saat aplikasi dimuat/refresh
  useEffect(() => {
    let isMounted = true;

    const initAuth = async () => {
      try {
        const response = await apiFetch<{ access_token: string; expires_in: number }>(
          "/auth/refresh",
          {
            method: "POST",
          },
        );

        if (!isMounted) return;

        if (response.ok && response.data) {
          setAccessToken(response.data.access_token);

          const meResponse = await apiFetch<{ user: AuthUser }>("/auth/me");

          if (!isMounted) return;

          if (meResponse.ok && meResponse.data) {
            setUser(meResponse.data.user);
          } else {
            setAccessToken(null);
            setUser(null);
          }
        } else {
          setAccessToken(null);
          setUser(null);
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

  // 2. FUNGSI LOGIN
  const login = useCallback(
    (token: string, userData: AuthUser) => {
      setAccessToken(token);
      setUser(userData);
      // AC-15.01: Post-Login Landing Page
      router.push("/work-orders/ongoing");
    },
    [router],
  );

  // 3. FUNGSI LOGOUT
  const logout = useCallback(async () => {
    if (user) {
      clearAllDraftsFor(user.id);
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
