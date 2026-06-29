"use client";

import type { JSX, ReactNode } from "react";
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

    useEffect(() => {
      function handleScroll() {
        setIsOpen(false);
      }

      if (isOpen) {
        window.addEventListener("scroll", handleScroll, true);
      }

      return () => {
        window.removeEventListener("scroll", handleScroll, true);
      };
    }, [isOpen]);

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
            className="fixed w-56 rounded-md shadow-lg bg-white ring-1 ring-gray-300 z-50 animate-fade-in"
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

export type TableActionLinkProps = {
  href: string;
  icon?: ReactNode;
  target?: string;
  onClickAction?: () => void;
  children: ReactNode;
  className?: string;
};

export function TableActionLink({
  href,
  icon,
  target,
  onClickAction,
  children,
  className = "",
}: TableActionLinkProps): JSX.Element {
  return (
    <Link
      href={href}
      {...(target !== undefined && { target })}
      {...(onClickAction !== undefined && { onClick: onClickAction })}
      className={`flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors ${className}`}
    >
      {icon && <span className="mr-3 text-gray-400 shrink-0">{icon}</span>}
      {children}
    </Link>
  );
}

export type TableActionButtonProps = {
  icon?: ReactNode;
  isLoading?: boolean;
  onClickAction?: () => void;
  disabled?: boolean;
  title?: string | undefined;
  children: ReactNode;
  className?: string;
};

export function TableActionButton({
  icon,
  isLoading,
  onClickAction,
  disabled,
  title,
  children,
  className = "",
}: TableActionButtonProps): JSX.Element {
  return (
    <button
      type="button"
      {...(onClickAction !== undefined && { onClick: onClickAction })}
      disabled={disabled}
      {...(title !== undefined && { title })}
      className={`w-full flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-left ${className}`}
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
