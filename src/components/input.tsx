import type { InputHTMLAttributes, ReactNode, JSX } from "react";
import { forwardRef } from "react";

export type InputProps = {
  label?: ReactNode;
  error?: string | undefined;
  mandatory?: boolean | undefined;
  layout?: "vertical" | "horizontal";
  disabledTooltip?: string | undefined;
} & InputHTMLAttributes<HTMLInputElement>;

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      mandatory,
      layout = "vertical",
      className = "",
      disabled,
      disabledTooltip,
      ...props
    },
    ref,
  ): JSX.Element => {
    const isHorizontal = layout === "horizontal";

    return (
      <div
        className={
          isHorizontal
            ? "flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 w-full"
            : "w-full"
        }
      >
        {label && (
          <label
            className={`text-sm text-gray-700 
              ${isHorizontal ? "sm:w-52 sm:shrink-0" : "block mb-1"}
            `}
          >
            {label} {mandatory && <span className="text-red-600">*</span>}
          </label>
        )}

        <div
          className="flex-1 min-w-0"
          title={disabled && disabledTooltip ? disabledTooltip : undefined}
        >
          <input
            ref={ref}
            disabled={disabled}
            className={`w-full border rounded px-3 py-2 text-sm transition-colors focus:outline-none focus:ring-1 ${
              error
                ? "border-red-500 focus:ring-red-500 focus:border-red-500 bg-red-50 text-red-600"
                : "border-gray-300 focus:border-blue-400 focus:ring-blue-400 text-gray-700 placeholder-gray-400"
            } ${disabled ? "bg-gray-100 cursor-not-allowed text-gray-500" : "bg-white"} ${className}`}
            {...props}
          />
          {error && <p className="text-red-600 text-xs mt-1">{error}</p>}
        </div>
      </div>
    );
  },
);

Input.displayName = "Input";
