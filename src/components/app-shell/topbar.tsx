"use client";

import { useTopbarPresenter } from "./topbar.presenter";
import AvatarDropdown from "./avatar-dropdown";
import { Bell, ChevronDown, Menu } from "lucide-react";

type TopBarProps = {
  onMenuClick: () => void;
};

export default function TopBar({ onMenuClick }: TopBarProps): React.JSX.Element {
  const { dropdownOpen, toggleDropdown, handleLogout, userName, initials } = useTopbarPresenter();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--color-divider,#e2e8f0)] bg-white px-6">
      <div className="flex items-center gap-4">
        {/* Tombol Hamburger menu untuk mengontrol Sidebar */}
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Toggle Sidebar"
          className="text-slate-500 hover:text-slate-700 transition-colors"
        >
          <Menu className="w-6 h-6" />
        </button>

        <div className="flex flex-col ml-1">
          <div className="text-red-600 font-bold text-xl tracking-tighter leading-none">
            PERKASA
          </div>
          <span className="text-[9px] text-slate-500 font-medium tracking-wide">
            Innovation Towards Intelligence
          </span>
        </div>
      </div>

      <div className="flex items-center gap-5">
        <button
          type="button"
          className="relative text-slate-500 hover:text-slate-800 transition-colors"
        >
          <Bell className="w-5 h-5" />
          <span className="absolute top-0 right-0 block h-2 w-2 rounded-full bg-red-600 ring-2 ring-white" />
        </button>

        <div className="relative">
          {/* Tombol untuk Dropdown Avatar */}
          <button
            type="button"
            aria-expanded={dropdownOpen}
            onClick={toggleDropdown}
            className="flex items-center gap-2 focus:outline-none"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white shadow-sm">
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
