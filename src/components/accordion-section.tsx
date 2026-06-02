"use client";

import type { JSX, ReactNode } from "react";
import { PlusCircle, MinusCircle, Lock } from "lucide-react";

export type AccordionSectionProps = {
  title: string;
  expanded: boolean;
  locked?: boolean;
  onToggleAction: () => void;
  children: ReactNode;
  badge?: ReactNode;
  actionButtons?: ReactNode;
};

function AccordionIcon({ locked, expanded }: { locked: boolean; expanded: boolean }): JSX.Element {
  if (locked) {
    return <Lock size={16} className="text-gray-400 shrink-0" />;
  }
  if (expanded) {
    return <MinusCircle size={18} className="text-gray-600 shrink-0" />;
  }
  return <PlusCircle size={18} className="text-gray-600 shrink-0" />;
}

export function AccordionSection({
  title,
  expanded,
  locked = false,
  onToggleAction,
  children,
  badge,
  actionButtons,
}: AccordionSectionProps): JSX.Element {
  const handleToggle = () => {
    if (!locked) onToggleAction();
  };

  return (
    <div
      className={`border border-gray-200 rounded-lg bg-white shadow-sm transition-opacity ${
        locked ? "opacity-50 cursor-not-allowed" : ""
      }`}
    >
      <button
        type="button"
        onClick={handleToggle}
        disabled={locked}
        className={`w-full flex items-center justify-between px-5 py-4 text-left transition-colors ${
          locked || expanded ? "bg-neutral-100" : "bg-white hover:bg-neutral-50"
        } ${locked ? "cursor-not-allowed" : "cursor-pointer"}`}
        aria-expanded={expanded}
      >
        <div className="flex items-center gap-3">
          <AccordionIcon locked={locked} expanded={expanded} />
          <span className={`text-sm font-semibold ${expanded ? "text-gray-900" : "text-gray-700"}`}>
            {title}
          </span>
          {badge}
        </div>
      </button>

      {expanded && !locked && (
        <div className="px-5 pb-5 border-t border-gray-100">
          {children}
          {actionButtons && <div className="flex justify-end mt-4">{actionButtons}</div>}
        </div>
      )}
    </div>
  );
}
