import Link from "next/link";
import React from "react";

export function SidebarLink({
  href,
  icon: Icon,
  label,
  isActive,
  collapsed,
}: {
  href: string;
  icon: React.ElementType;
  label: string;
  isActive: boolean;
  collapsed: boolean;
}): React.JSX.Element {
  return (
    <Link
      href={href}
      className={`
        flex items-center gap-3 mx-2 px-4 py-3 rounded-md transition-colors
        ${isActive ? "bg-primary/10 text-primary font-semibold" : "text-slate-700 hover:bg-slate-50 font-medium"}
      `}
    >
      <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? "text-primary" : "text-slate-400"}`} />
      <span
        className={`text-sm whitespace-nowrap transition-all duration-200 overflow-hidden ${
          collapsed ? "opacity-0 w-0" : "opacity-100 w-full"
        }`}
      >
        {label}
      </span>
    </Link>
  );
}
