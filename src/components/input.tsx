"use client";

import type { InputHTMLAttributes, ReactNode, JSX } from "react";
import { forwardRef, useEffect, useRef } from "react";

export type InputProps = {
  label?: ReactNode;
  error?: string | undefined;
  mandatory?: boolean | undefined;
  layout?: "vertical" | "horizontal";
  disabledTooltip?: string | undefined;
} & InputHTMLAttributes<HTMLInputElement>;

// Writes through the native <input> value setter and re-dispatches a real
// "input" event so React's own synthetic onChange fires naturally — used
// only to recover a keystroke that landed on the raw DOM before hydration
// attached React's controlled-value binding (FE-CR-02). Guarded for SSR,
// where `window` does not exist at module-evaluation time.
const nativeInputValueSetter =
  typeof window !== "undefined"
    ? Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set
    : undefined;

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
    forwardedRef,
  ): JSX.Element => {
    const isHorizontal = layout === "horizontal";
    const internalRef = useRef<HTMLInputElement | null>(null);
    const hasSyncedRef = useRef(false);

    const valuePropRef = useRef(props.value);
    valuePropRef.current = props.value;

    const setRefs = (node: HTMLInputElement | null): void => {
      internalRef.current = node;
      if (typeof forwardedRef === "function") {
        forwardedRef(node);
      } else if (forwardedRef) {
        forwardedRef.current = node;
      }
    };

    useEffect(() => {
      if (hasSyncedRef.current) return;
      hasSyncedRef.current = true;

      if (valuePropRef.current === undefined) return;

      const node = internalRef.current;
      if (!node) return;

      if (valuePropRef.current === "" && node.value !== "" && nativeInputValueSetter) {
        nativeInputValueSetter.call(node, node.value);
        node.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }, []);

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
            ref={setRefs}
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
