import type { ButtonHTMLAttributes, ReactNode, JSX } from "react";

export type ButtonProps = {
  variant?: "primary" | "outline";
  children: ReactNode;
} & ButtonHTMLAttributes<HTMLButtonElement>;

export default function Button({
  variant = "primary",
  className = "",
  disabled,
  children,
  ...props
}: ButtonProps): JSX.Element {
  const baseStyles =
    "flex-1 sm:flex-none justify-center flex items-center gap-1.5 px-4 py-1.5 rounded text-sm font-medium transition-colors";

  let variantStyles = "";

  if (disabled) {
    variantStyles = "bg-gray-50 text-gray-400 border border-gray-200 cursor-not-allowed";
  } else {
    switch (variant) {
      case "primary":
        variantStyles =
          "bg-blue-600 text-white hover:bg-blue-700 border border-transparent cursor-pointer";
        break;
      case "outline":
      default:
        variantStyles =
          "text-gray-700 bg-white border border-gray-300 hover:bg-gray-100 cursor-pointer";
        break;
    }
  }

  return (
    <button
      disabled={disabled}
      className={`${baseStyles} ${variantStyles} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
