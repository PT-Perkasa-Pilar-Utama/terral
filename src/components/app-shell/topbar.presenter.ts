"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type TopbarPresenter = {
  dropdownOpen: boolean;
  toggleDropdown: () => void;
  closeDropdown: () => void;
  handleLogout: () => void;
  userName: string;
  initials: string;
};

export function useTopbarPresenter(): TopbarPresenter {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const router = useRouter();

  const toggleDropdown = (): void => setDropdownOpen((prev) => !prev);
  const closeDropdown = (): void => setDropdownOpen(false);

  const handleLogout = (): void => {
    closeDropdown();
    router.push("/auth/login");
  };

  const userName = "Admin Budi";
  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return { dropdownOpen, toggleDropdown, closeDropdown, handleLogout, userName, initials };
}
