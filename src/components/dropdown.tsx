import type { SelectHTMLAttributes, ReactNode, JSX } from "react";
import { forwardRef } from "react";
import { ChevronDown } from "lucide-react";

export type SelectProps = {
  label?: ReactNode;
  error?: string | undefined;
  mandatory?: boolean | undefined;
  layout?: "vertical" | "horizontal";
  options: { label: string; value: string }[];
  placeholder?: string;
} & SelectHTMLAttributes<HTMLSelectElement>;

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      label,
      error,
      mandatory,
      layout = "vertical",
      options,
      className = "",
      disabled,
      placeholder = "Pilih salah satu...",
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

        <div className="flex-1 min-w-0 relative">
          <select
            ref={ref}
            disabled={disabled}
            className={`w-full border rounded px-3 py-2 text-sm appearance-none transition-colors focus:outline-none focus:ring-1 ${
              error
                ? "border-red-500 focus:ring-red-500 focus:border-red-500 bg-red-50 text-red-600"
                : "border-gray-300 focus:border-blue-400 focus:ring-blue-500 text-gray-700"
            } ${disabled ? "bg-gray-100 cursor-not-allowed text-gray-400" : "bg-white"} ${className}`}
            {...props}
          >
            <option value="" disabled hidden>
              {placeholder}
            </option>
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            size={15}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-700 pointer-events-none"
          />
        </div>
        {error && <p className="text-red-600 text-xs mt-1">{error}</p>}
      </div>
    );
  },
);

Select.displayName = "Select";
