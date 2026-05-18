"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, setAccessToken } from "@/lib/api-client";

type TopbarPresenter = {
  dropdownOpen: boolean;
  toggleDropdown: () => void;
  closeDropdown: () => void;
  handleLogout: () => Promise<void>;
  userName: string;
  initials: string;
};

export function useTopbarPresenter(): TopbarPresenter {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const router = useRouter();

  const toggleDropdown = (): void => setDropdownOpen((prev) => !prev);
  const closeDropdown = (): void => setDropdownOpen(false);

  const handleLogout = async (): Promise<void> => {
    closeDropdown();

    const result = await apiFetch("/auth/logout", { method: "POST" });

    if (!result.ok) {
      console.error("Logout API failed:", result.error.message);
    }

    setAccessToken(null);

    router.push("/login");
  };

  const userName = "Admin Budi";
  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return {
    dropdownOpen,
    toggleDropdown,
    closeDropdown,
    handleLogout,
    userName,
    initials,
  };
}
