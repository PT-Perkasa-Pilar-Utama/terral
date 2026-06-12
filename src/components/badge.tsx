import type { JSX, ReactNode } from "react";

const VARIANT_CLASSES = {
  success: "bg-green-100 border-2 border-green-200 text-green-700",
  warning: "bg-yellow-100 border-2 border-yellow-200 text-yellow-700",
  error: "bg-red-100 border-2 border-red-200 text-red-700",
  info: "bg-blue-100 border-2 border-blue-200 text-blue-700",
  neutral: "bg-gray-100 border-2 border-gray-200 text-gray-600",
} as const;

export type BadgeVariant = keyof typeof VARIANT_CLASSES;

export type BadgeProps = {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
};

export function Badge({ children, variant = "neutral", className = "" }: BadgeProps): JSX.Element {
  return (
    <span
      className={`inline-flex items-center px-4 py-0.5 rounded-xl text-sm font-medium ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
