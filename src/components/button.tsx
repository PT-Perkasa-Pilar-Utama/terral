import type { ButtonHTMLAttributes, AnchorHTMLAttributes, ReactNode, JSX } from "react";
import Link from "next/link";
import type { LinkProps } from "next/link";

export type ButtonProps = {
  variant?: "primary" | "outline";
  children: ReactNode;
} & ButtonHTMLAttributes<HTMLButtonElement>;

const getButtonStyles = (variant: "primary" | "outline", disabled?: boolean) => {
  const baseStyles =
    "justify-center flex-1 sm:flex-none flex items-center gap-1.5 px-4 py-1.5 rounded text-sm font-medium transition-colors shadow-sm shrink-0";

  if (disabled) {
    if (variant === "primary") {
      return `${baseStyles} bg-slate-200 text-slate-500 border border-transparent cursor-not-allowed`;
    }
    return `${baseStyles} bg-gray-50 text-gray-400 border border-gray-200 cursor-not-allowed`;
  }

  if (variant === "primary") {
    return `${baseStyles} bg-blue-600 text-white hover:bg-blue-700 border border-transparent cursor-pointer`;
  }

  return `${baseStyles} text-gray-700 bg-white border border-gray-300 hover:bg-gray-100 cursor-pointer`;
};

export default function Button({
  variant = "primary",
  className = "",
  disabled,
  children,
  ...props
}: ButtonProps): JSX.Element {
  return (
    <button
      disabled={disabled}
      className={`${getButtonStyles(variant, disabled)} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export type LinkButtonProps = {
  variant?: "primary" | "outline";
  children: ReactNode;
  className?: string;
} & LinkProps &
  AnchorHTMLAttributes<HTMLAnchorElement>;

export function LinkButton({
  variant = "primary",
  className = "",
  children,
  ...props
}: LinkButtonProps): JSX.Element {
  return (
    <Link className={`${getButtonStyles(variant, false)} ${className}`} {...props}>
      {children}
    </Link>
  );
}
