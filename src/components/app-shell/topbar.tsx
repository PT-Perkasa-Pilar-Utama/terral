"use client";

import Image from "next/image";
import { useTopbarPresenter } from "./topbar.presenter";

type TopBarProps = {
  onMenuClick?: () => void;
};

export default function TopBar({ onMenuClick }: TopBarProps): React.JSX.Element {
  const { dropdownOpen, toggleDropdown, closeDropdown, handleLogout, userName, initials } =
    useTopbarPresenter();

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
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
            />
          </svg>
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
            <svg
              className={`w-3.5 h-3.5 text-slate-400 transition-transform ${dropdownOpen ? "rotate-180" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>

          {dropdownOpen && (
            <AvatarDropdown
              initials={initials}
              userName={userName}
              onClose={closeDropdown}
              onLogout={handleLogout}
            />
          )}
        </div>
      </div>
    </header>
  );
}

// ─── sub-component ────────────────────────────────────────────────────────────

type AvatarDropdownProps = {
  initials: string;
  userName: string;
  onClose: () => void;
  onLogout: () => void;
};

function AvatarDropdown({
  initials,
  userName,
  onClose,
  onLogout,
}: AvatarDropdownProps): React.JSX.Element {
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div
        role="menu"
        className="absolute right-0 top-10 z-50 w-56 rounded-2xl border border-slate-100 bg-white shadow-xl overflow-hidden"
      >
        {/* Info pengguna */}
        <div className="flex items-center gap-3 px-4 py-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-600 text-sm font-bold text-white flex-shrink-0">
            {initials}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-semibold text-slate-800 truncate">{userName}</span>
            <span className="text-xs text-slate-400 truncate">{userName}</span>
          </div>
        </div>

        <div className="mx-4 border-t border-slate-100" />

        <button
          type="button"
          role="menuitem"
          className="flex items-center gap-3 w-full px-4 py-3 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <svg
            className="w-[1.1rem] h-[1.1rem] text-slate-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.75}
              d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"
            />
            <circle
              cx="12"
              cy="7"
              r="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.75}
            />
          </svg>
          Akun
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={onLogout}
          className="flex items-center gap-3 w-full px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors"
        >
          <svg
            className="w-[1.1rem] h-[1.1rem]"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.75}
              d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"
            />
            <polyline
              points="16 17 21 12 16 7"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.75}
            />
            <line
              x1="21"
              y1="12"
              x2="9"
              y2="12"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.75}
            />
          </svg>
          Keluar
        </button>
      </div>
    </>
  );
}
