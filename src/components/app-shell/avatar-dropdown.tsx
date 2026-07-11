"use client";

import { LogOut, User } from "lucide-react";

type AvatarDropdownProps = {
  isOpen?: boolean;
  initials: string;
  userName: string;
  userRole: string;
  onLogout: () => void;
};

/**
 * Dropdown menu attached to the topbar avatar button.
 * Structure (per Figma "UserInfo Option"):
 *   1. Header — avatar + name + role
 *   2. Account menu item
 *   3. Logout menu item (red)
 *
 * Positioning: absolute, anchored to the avatar button (right-0 top-12).
 * The click-outside overlay is rendered by topbar.tsx.
 */
export default function AvatarDropdown({
  isOpen = true,
  initials,
  userName,
  userRole,
  onLogout,
}: AvatarDropdownProps): React.JSX.Element {
  return (
    <div
      role="menu"
      aria-label="User menu"
      className={`absolute right-0 top-13 mt-1 w-56 rounded-md border border-[var(--color-divider,#e2e8f0)] bg-white shadow-lg z-50 overflow-hidden transform transition-all duration-200 origin-top-right ${
        isOpen
          ? "scale-100 opacity-100 pointer-events-auto"
          : "scale-95 opacity-0 pointer-events-none"
      }`}
    >
      {/* ── Header: avatar + name + role ── */}
      <div className="flex items-center gap-3 px-4 py-4">
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-red-600 text-sm font-bold text-white select-none">
          {initials}
        </span>
        <div className="flex flex-col min-w-0">
          <span className="text-sm font-semibold text-slate-800 truncate">{userName}</span>
          <span className="text-xs text-slate-500 truncate">{userRole}</span>
        </div>
      </div>

      <div className="border-t border-[var(--color-divider,#e2e8f0)]" />

      {/* ── Account ── */}
      <button
        type="button"
        role="menuitem"
        onClick={(e) => e.preventDefault()}
        title="Fitur belum tersedia"
        className="flex items-center gap-3 w-full px-4 py-3 text-sm text-slate-400 cursor-not-allowed opacity-80"
      >
        <User className="w-[1.1rem] h-[1.1rem]" />
        Account
      </button>

      <div className="border-t border-[var(--color-divider,#e2e8f0)]" />

      {/* ── Logout ── */}
      <button
        type="button"
        role="menuitem"
        onClick={onLogout}
        className="flex items-center gap-3 w-full px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors"
      >
        <LogOut className="w-[1.1rem] h-[1.1rem]" />
        Logout
      </button>
    </div>
  );
}
