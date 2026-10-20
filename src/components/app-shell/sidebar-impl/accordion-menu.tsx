"use client";

import { ChevronDown } from "lucide-react";
import React, { useState, useEffect } from "react";

type AccordionMenuProps = {
  icon: React.ElementType;
  label: string;
  isActive: boolean;
  collapsed: boolean;
  children: React.ReactNode;
  defaultOpen?: boolean;
  isOpen?: boolean;
  onToggle?: () => void;
  isSubMenu?: boolean;
};

export function AccordionMenu({
  icon: Icon,
  label,
  isActive,
  collapsed,
  children,
  defaultOpen = false,
  isOpen: controlledIsOpen,
  onToggle,
  isSubMenu = false,
}: AccordionMenuProps): React.JSX.Element {
  const [internalIsOpen, setInternalIsOpen] = useState(defaultOpen || isActive);

  const isControlled = controlledIsOpen !== undefined;
  const isOpen = isControlled ? controlledIsOpen : internalIsOpen;

  useEffect(() => {
    if (!isControlled && isActive) {
      setInternalIsOpen(true);
    }
  }, [isActive, isControlled]);

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    if (isControlled) {
      onToggle?.();
    } else {
      setInternalIsOpen((prev) => !prev);
    }
  };

  if (isSubMenu) {
    return (
      <div className="flex flex-col">
        <button
          type="button"
          onClick={handleToggle}
          className={`
            flex items-center justify-between w-full py-1.5 transition-colors cursor-pointer text-sm
            ${isActive ? "text-primary font-bold" : "text-slate-600 hover:text-slate-900 font-medium"}
          `}
        >
          <div className="flex items-center gap-2">
            <Icon
              className={`w-4 h-4 flex-shrink-0 ${isActive ? "text-primary" : "text-slate-400"}`}
            />
            <span
              className={`whitespace-nowrap transition-all duration-200 overflow-hidden ${
                collapsed ? "opacity-0 w-0" : "opacity-100 w-full text-left"
              }`}
            >
              {label}
            </span>
          </div>
          {!collapsed && (
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 mr-2 ${
                isOpen ? "rotate-180" : ""
              }`}
            />
          )}
        </button>
        <div
          className={`transition-all duration-200 overflow-hidden ${
            collapsed || !isOpen ? "max-h-0 opacity-0" : "max-h-[500px] opacity-100"
          }`}
        >
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <button
        type="button"
        onClick={handleToggle}
        className={`
          flex items-center justify-between mx-2 px-4 py-3 rounded-md transition-colors w-[calc(100%-1rem)] cursor-pointer
          ${isActive ? "bg-primary/10 text-primary" : "text-slate-700 hover:bg-slate-50"}
        `}
      >
        <div className="flex items-center gap-3">
          <Icon
            className={`w-5 h-5 flex-shrink-0 ${isActive ? "text-primary" : "text-slate-400"}`}
          />
          <span
            className={`text-sm whitespace-nowrap transition-all duration-200 overflow-hidden ${
              isActive ? "font-semibold" : "font-medium"
            } ${collapsed ? "opacity-0 w-0" : "opacity-100 w-full text-left"}`}
          >
            {label}
          </span>
        </div>
        {!collapsed && (
          <ChevronDown
            className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        )}
      </button>
      <div
        className={`transition-all duration-200 overflow-hidden ${
          collapsed || !isOpen ? "max-h-0 opacity-0" : "max-h-[800px] opacity-100"
        }`}
      >
        {children}
      </div>
    </div>
  );
}
