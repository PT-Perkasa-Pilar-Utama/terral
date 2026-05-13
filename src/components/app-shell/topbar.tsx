"use client";

import { useState } from "react";

// Topbar component. Sprint-0 scope: render a "Surat Perintah Kerja (SPK)"
// heading on the left and an avatar menu on the right with a Logout entry.
// The auth context lands in TL-13 → FE-S1-03; for now the avatar shows a
// hardcoded placeholder name and Logout is a no-op.
export function TopBar(): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const userName = "Admin1"; // Replaced by useAuth().user.name in FE-S1-01.

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--color-divider)] bg-[var(--color-surface-elevated)] px-6 py-3">
      <h1 className="text-sm font-semibold text-slate-700">Surat Perintah Kerja (SPK)</h1>
      <div className="relative">
        <button
          type="button"
          aria-label="Account menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-300"
        >
          {userName.slice(0, 1)}
        </button>
        {open ? (
          <div
            role="menu"
            className="absolute right-0 mt-2 w-44 rounded-[var(--radius-input)] border border-[var(--color-divider)] bg-[var(--color-surface-elevated)] shadow-md"
          >
            <div className="border-b border-[var(--color-divider)] px-4 py-2 text-xs text-slate-500">
              {userName}
            </div>
            <button
              type="button"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="block w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
            >
              Logout
            </button>
          </div>
        ) : null}
      </div>
    </header>
  );
}
