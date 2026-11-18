"use client";

import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useNotifications } from "@/contexts/notification-context";
import type { AppNotification } from "@/lib/local-notifications";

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
  recentNotifications: AppNotification[];
  unreadCount: number;
  onNotificationClick: (item: AppNotification) => void;
  onMarkAllAsRead: () => void;
  selectedNotification: AppNotification | null;
  closeNotificationDetail: () => void;
};

const RECENT_NOTIFICATION_LIMIT = 5;

export function useTopbarPresenter(): TopbarPresenter {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<AppNotification | null>(null);
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();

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

  const onNotificationClick = (item: AppNotification): void => {
    markAsRead(item.id);
    if (item.details !== undefined && item.details.length > 0) {
      setSelectedNotification(item);
      setNotifOpen(false);
    }
  };
  const closeNotificationDetail = (): void => setSelectedNotification(null);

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
    recentNotifications: notifications.slice(0, RECENT_NOTIFICATION_LIMIT),
    unreadCount,
    onNotificationClick,
    onMarkAllAsRead: markAllAsRead,
    selectedNotification,
    closeNotificationDetail,
  };
}
