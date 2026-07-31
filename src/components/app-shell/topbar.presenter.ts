"use client";

import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";

type TopbarPresenter = {
  notifOpen: boolean;
  toggleNotif: () => void;
  closeNotif: () => void;
  dropdownOpen: boolean;
  toggleDropdown: () => void;
  closeDropdown: () => void;
  handleLogout: () => Promise<void>;
  userName: string;
  userRole: string;
  initials: string;
};

export function useTopbarPresenter(): TopbarPresenter {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const { user, logout } = useAuth();

  const toggleDropdown = (): void => {
    setDropdownOpen((prev) => !prev);
    if (notifOpen) setNotifOpen(false);
  };
  const closeDropdown = (): void => setDropdownOpen(false);

  const toggleNotif = (): void => {
    setNotifOpen((prev) => !prev);
    if (dropdownOpen) setDropdownOpen(false);
  };
  const closeNotif = (): void => setNotifOpen(false);

  const handleLogout = async (): Promise<void> => {
    closeDropdown();
    await logout();
  };

  const userName = user?.name ?? "Unknown";
  const userRole = user?.role ?? "Unknown";

  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return {
    notifOpen,
    toggleNotif,
    closeNotif,
    dropdownOpen,
    toggleDropdown,
    closeDropdown,
    handleLogout,
    userName,
    userRole,
    initials,
  };
}
