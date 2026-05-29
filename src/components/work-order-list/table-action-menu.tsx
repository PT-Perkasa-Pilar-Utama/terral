"use client";

import type { JSX, ReactNode, ComponentProps } from "react";
import { useState, useRef, useEffect, forwardRef, useImperativeHandle } from "react";
import Link from "next/link";
import { MoreVertical, Loader2 } from "lucide-react";

export type TableActionMenuRef = {
  closeMenu: () => void;
};

export type TableActionMenuProps = {
  children: ReactNode;
};

const TableActionMenu = forwardRef<TableActionMenuRef, TableActionMenuProps>(
  ({ children }, ref): JSX.Element => {
    const [isOpen, setIsOpen] = useState(false);
    const [position, setPosition] = useState({ top: 0, left: 0 });

    const buttonRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);

    useImperativeHandle(ref, () => ({
      closeMenu: () => setIsOpen(false),
    }));

    useEffect(() => {
      function handleClickOutside(event: MouseEvent) {
        if (
          event.target instanceof Node &&
          menuRef.current &&
          !menuRef.current.contains(event.target) &&
          !buttonRef.current?.contains(event.target)
        ) {
          setIsOpen(false);
        }
      }

      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }, []);

    const handleToggle = () => {
      if (!buttonRef.current) return;
      const rect = buttonRef.current.getBoundingClientRect();

      let calcLeft = rect.left - 200;
      if (calcLeft < 10) calcLeft = 10;
      else if (calcLeft + 224 > window.innerWidth) calcLeft = window.innerWidth - 234;

      setPosition({ top: rect.bottom + 8, left: calcLeft });
      setIsOpen((prev) => !prev);
    };

    return (
      <>
        <button
          ref={buttonRef}
          onClick={handleToggle}
          className="p-1.5 rounded text-gray-500 hover:bg-gray-100 transition-colors"
          aria-label="Aksi"
        >
          <MoreVertical size={16} />
        </button>

        {isOpen && (
          <div
            ref={menuRef}
            className="fixed w-56 rounded-md shadow-lg bg-white ring-1 ring-gray-300 z-99999 animate-fade-in"
            style={{
              top: position.top,
              left: position.left,
            }}
          >
            <div className="py-1 text-left">{children}</div>
          </div>
        )}
      </>
    );
  },
);

TableActionMenu.displayName = "TableActionMenu";
export default TableActionMenu;

export type TableActionLinkProps = ComponentProps<typeof Link> & {
  icon?: ReactNode;
};

export function TableActionLink({
  icon,
  children,
  className = "",
  ...props
}: TableActionLinkProps): JSX.Element {
  return (
    <Link
      className={`flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors ${className}`}
      {...props}
    >
      {icon && <span className="mr-3 text-gray-400 shrink-0">{icon}</span>}
      {children}
    </Link>
  );
}

export type TableActionButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: ReactNode;
  isLoading?: boolean;
};

export function TableActionButton({
  icon,
  isLoading,
  children,
  className = "",
  ...props
}: TableActionButtonProps): JSX.Element {
  return (
    <button
      className={`w-full flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-left ${className}`}
      {...props}
    >
      {isLoading ? (
        <Loader2 size={14} className="mr-3 text-gray-400 animate-spin shrink-0" />
      ) : (
        icon && <span className="mr-3 text-gray-400 shrink-0">{icon}</span>
      )}
      {children}
    </button>
  );
}
