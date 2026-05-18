"use client";

import { LogOut } from "lucide-react";

type AvatarDropdownProps = {
  userName: string;
  onLogout: () => void;
};

export default function AvatarDropdown({
  userName,
  onLogout,
}: AvatarDropdownProps): React.JSX.Element {
  return (
    <div
      role="menu"
      className="absolute right-0 top-12 mt-1 w-44 rounded-md border border-[var(--color-divider,#e2e8f0)] bg-white shadow-lg py-1 z-50"
    >
      <div className="border-b border-[var(--color-divider,#e2e8f0)] px-4 py-2 text-xs text-slate-500 bg-slate-50">
        {userName}
      </div>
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
