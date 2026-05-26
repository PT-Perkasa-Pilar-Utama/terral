"use client";

import Image from "next/image";
import { Bell, ChevronDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useTopbarPresenter } from "./topbar.presenter";
import AvatarDropdown from "./avatar-dropdown";

type TopBarProps = {
  sidebarOpen: boolean;
  onMenuClick: () => void;
};

export default function TopBar({ sidebarOpen, onMenuClick }: TopBarProps): React.JSX.Element {
  const { dropdownOpen, toggleDropdown, handleLogout, userName, userRole, initials } =
    useTopbarPresenter();

  const CollapseIcon = sidebarOpen ? PanelLeftClose : PanelLeftOpen;

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--color-divider,#e2e8f0)] bg-white px-6">
      {/* ── Left: collapse + logo ── */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label={sidebarOpen ? "Tutup sidebar" : "Buka sidebar"}
          className="text-slate-400 hover:text-slate-600 transition-colors"
        >
          <CollapseIcon className="w-5 h-5" />
        </button>

        <Image
          src="/logo.png"
          alt="PERKASA – Innovation Towards Intelligence"
          width={160}
          height={36}
          priority
          style={{ height: "28px", width: "auto" }}
        />
      </div>

      {/* ── Right: bell + avatar ── */}
      <div className="flex items-center gap-5">
        {/* Bell with notification dot */}
        <button
          type="button"
          aria-label="Notifikasi"
          className="relative text-slate-500 hover:text-slate-800 transition-colors"
        >
          <Bell className="w-5 h-5" />
          <span className="absolute -top-0.5 -right-0.5 block h-2 w-2 rounded-full bg-red-600 ring-2 ring-white" />
        </button>

        {/* Avatar button + dropdown */}
        <div className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={dropdownOpen}
            onClick={toggleDropdown}
            className="flex items-center gap-2 focus:outline-none"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white shadow-sm select-none">
              {initials}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                dropdownOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {dropdownOpen && (
            <>
              <div className="fixed inset-0 z-40" aria-hidden="true" onClick={toggleDropdown} />
              <AvatarDropdown
                initials={initials}
                userName={userName}
                userRole={userRole}
                onLogout={handleLogout}
              />
            </>
          )}
        </div>
      </div>
    </header>
  );
}
