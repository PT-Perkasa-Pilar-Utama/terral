"use client";

import Image from "next/image";
import { Bell, ChevronDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useTopbarPresenter } from "./topbar.presenter";
import AvatarDropdown from "./avatar-dropdown";
import NotificationDropdown from "./notification-dropdown";
import { NotificationDetailModal } from "./notification-detail-modal";

type TopBarProps = {
  sidebarOpen: boolean;
  onMenuClick: () => void;
};

export default function TopBar({ sidebarOpen, onMenuClick }: TopBarProps): React.JSX.Element {
  const {
    notifOpen,
    toggleNotif,
    dropdownOpen,
    toggleDropdown,
    handleLogout,
    userName,
    userRole,
    initials,
    recentNotifications,
    unreadCount,
    onNotificationClick,
    onMarkAllAsRead,
    selectedNotification,
    closeNotificationDetail,
  } = useTopbarPresenter();

  const CollapseIcon = sidebarOpen ? PanelLeftClose : PanelLeftOpen;

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--color-divider,#e2e8f0)] bg-white px-4 md:px-6">
        <div className="flex items-center gap-3 md:gap-4">
          <button
            type="button"
            onClick={onMenuClick}
            aria-label={sidebarOpen ? "Tutup sidebar" : "Buka sidebar"}
            className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer active:scale-95"
          >
            <CollapseIcon className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2">
            <Image
              src="/logo-256x256.png"
              alt="Logo"
              width={32}
              height={32}
              priority
              className="h-8 w-auto"
            />
            <span className="font-bold text-primary text-sm sm:text-base hidden sm:block tracking-wide">
              PT. BANGUN DJAJA SENTOSA
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 md:gap-5 h-full">
          <div className="relative flex items-center">
            <button
              type="button"
              aria-label={
                unreadCount > 0 ? `Notifikasi, ${unreadCount} belum dibaca` : "Notifikasi"
              }
              onClick={toggleNotif}
              className="relative flex items-center justify-center text-slate-500 hover:text-slate-800 transition-all active:scale-95"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 block h-2 w-2 rounded-full bg-red-600 ring-2 ring-white" />
              )}
            </button>

            {notifOpen && (
              <div className="fixed inset-0 z-40" aria-hidden="true" onClick={toggleNotif} />
            )}
            <NotificationDropdown
              isOpen={notifOpen}
              items={recentNotifications}
              unreadCount={unreadCount}
              onItemClick={onNotificationClick}
              onMarkAllAsRead={onMarkAllAsRead}
            />
          </div>

          <div className="relative flex items-center">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={dropdownOpen}
              onClick={toggleDropdown}
              className="flex items-center gap-2 focus:outline-none transition-transform active:scale-95"
            >
              <span className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-primary text-xs font-bold text-white shadow-sm select-none">
                {initials}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 hidden sm:block ${
                  dropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {dropdownOpen && (
              <div className="fixed inset-0 z-40" aria-hidden="true" onClick={toggleDropdown} />
            )}
            <AvatarDropdown
              isOpen={dropdownOpen}
              initials={initials}
              userName={userName}
              userRole={userRole}
              onLogout={handleLogout}
            />
          </div>
        </div>
      </header>

      {/* Outside <header>: the sticky z-30 header creates a stacking context
          that would trap this z-50 modal beneath other page content. */}
      <NotificationDetailModal
        notification={selectedNotification}
        onClose={closeNotificationDetail}
      />
    </>
  );
}
