"use client";

import Image from "next/image";
import { useTopbarPresenter } from "./topbar.presenter";
import AvatarDropdown from "./avatar-dropdown";
import { Bell, ChevronDown } from "lucide-react";

type TopBarProps = {
  onMenuClick?: () => void;
};

export default function TopBar({ onMenuClick }: TopBarProps): React.JSX.Element {
  const { dropdownOpen, toggleDropdown, handleLogout, userName, initials } = useTopbarPresenter();

  return (
    <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between border-b border-slate-200 bg-white px-4">
      {/* Kiri */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Buka/tutup sidebar"
          onClick={onMenuClick}
          className="flex items-center justify-center w-8 h-8 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded transition-colors"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <rect x="3" y="3" width="8" height="8" rx="1" strokeWidth={1.75} />
            <rect x="13" y="3" width="8" height="8" rx="1" strokeWidth={1.75} />
            <rect x="3" y="13" width="8" height="8" rx="1" strokeWidth={1.75} />
            <rect x="13" y="13" width="8" height="8" rx="1" strokeWidth={1.75} />
          </svg>
        </button>

        <div className="relative w-[130px] h-[34px]">
          <Image
            src="/logo.png"
            alt="Perkasa — Innovation Towards Intelligence"
            fill
            priority
            sizes="130px"
            className="object-contain object-left"
          />
        </div>
      </div>

      {/* Kanan */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          aria-label="Notifikasi"
          className="relative flex items-center justify-center text-slate-500 hover:text-slate-800 transition-colors"
        >
          <Bell className="w-5 h-5" />
          <span className="absolute top-0 right-0 block h-2 w-2 rounded-full bg-red-600 ring-2 ring-white" />
        </button>

        <div className="relative">
          <button
            type="button"
            aria-expanded={dropdownOpen}
            aria-label="Menu pengguna"
            onClick={toggleDropdown}
            className="flex items-center gap-1.5 focus:outline-none"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">
              {initials}
            </div>
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 transition-transform ${dropdownOpen ? "rotate-180" : ""}`}
            />
          </button>

          {dropdownOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={toggleDropdown} />
              <AvatarDropdown userName={userName} onLogout={handleLogout} />
            </>
          )}
        </div>
      </div>
    </header>
  );
}
