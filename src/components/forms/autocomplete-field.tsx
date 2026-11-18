"use client";

import type { JSX, KeyboardEvent, ReactNode } from "react";
import { useState, useRef, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { useAutocomplete } from "./use-autocomplete";
import type { AutocompleteFetcher, AutocompleteParams } from "./use-autocomplete";

export type AutocompleteFieldProps<TRow> = {
  label?: ReactNode | undefined;
  placeholder?: string | undefined;
  resource?: "customers" | "materials" | "locations" | "vehicles" | "drivers" | undefined;
  fetcher?: AutocompleteFetcher<TRow> | undefined;
  filter?: Record<string, string> | undefined;
  value: string | null;
  onChange: (id: string | null, row: TRow | null) => void;
  displayKey?: string | undefined;
  error?: string | undefined;
  mandatory?: boolean | undefined;
  layout?: "vertical" | "horizontal" | undefined;
  variant?: "default" | "bare" | undefined;
  disabled?: boolean | undefined;
  disabledTooltip?: string | undefined;
  initialLabel?: string | undefined;
  hideCode?: boolean | undefined;
  direction?: "up" | "down" | undefined;
};

export function AutocompleteField<
  TRow extends { id: string; code?: string; [key: string]: unknown },
>({
  label,
  placeholder = "Ketik di sini...",
  resource,
  fetcher,
  filter,
  onChange,
  displayKey = "name",
  error,
  mandatory,
  layout = "vertical",
  variant = "default",
  disabled,
  disabledTooltip,
  initialLabel = "",
  hideCode = false,
  value,
  direction = "down",
}: AutocompleteFieldProps<TRow>): JSX.Element {
  const [inputValue, setInputValue] = useState(initialLabel);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const isFocusedRef = useRef(false);

  const params: AutocompleteParams<TRow> = {
    query: inputValue,
  };
  if (resource) {
    params.resource = resource;
  }
  if (fetcher) {
    params.fetcher = fetcher;
  }
  if (filter) {
    params.filter = filter;
  }

  const { items, loading } = useAutocomplete<TRow>(params);

  useEffect(() => {
    if (value === "" && !isFocusedRef.current) {
      setInputValue("");
    }
  }, [value]);

  useEffect(() => {
    if (!isFocusedRef.current) {
      setInputValue(initialLabel);
    }
  }, [initialLabel]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        event.target instanceof Node &&
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    function handleScroll(event: Event): void {
      if (event.target instanceof Node && wrapperRef.current?.contains(event.target)) return;
      setIsOpen(false);
    }
    window.addEventListener("scroll", handleScroll, true);
    return () => window.removeEventListener("scroll", handleScroll, true);
  }, [isOpen]);

  const handleSelect = (item: TRow): void => {
    const displayValue = item[displayKey] ? String(item[displayKey]) : "";
    setInputValue(displayValue);
    onChange(item.id, item);
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (!isOpen) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else {
        setActiveIndex((prev) => (prev < items.length - 1 ? prev + 1 : prev));
      }
    } else if (!isOpen) {
      return;
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0 && items[activeIndex]) {
        handleSelect(items[activeIndex]);
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  const isHorizontal = layout === "horizontal";
  const activeError = isOpen ? undefined : error;

  const renderDropdownContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center p-4 text-sm text-gray-500">
          <Loader2 size={16} className="animate-spin mr-2" /> Memuat data...
        </div>
      );
    }

    if (items.length === 0) {
      return <div className="p-4 text-sm text-gray-500 text-center">Data tidak ditemukan</div>;
    }

    return (
      <ul className="py-1">
        {items.map((item, index) => {
          const displayValue = item[displayKey] ? String(item[displayKey]) : "";
          return (
            <li
              key={item.id}
              onMouseDown={(e) => {
                e.preventDefault();
                handleSelect(item);
              }}
              onMouseEnter={() => setActiveIndex(index)}
              className={`px-4 py-2 text-sm cursor-pointer transition-colors ${
                activeIndex === index
                  ? "bg-blue-50 text-blue-700"
                  : "text-gray-700 hover:bg-gray-50"
              }`}
            >
              {item.code && !hideCode ? (
                <span>
                  <span className="font-medium">{item.code}</span> - {displayValue}
                </span>
              ) : (
                displayValue
              )}
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <div
      ref={wrapperRef}
      className={
        isHorizontal ? "flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 w-full" : "w-full"
      }
    >
      {label && (
        <label
          className={`text-sm text-gray-700 ${isHorizontal ? "sm:w-52 sm:shrink-0" : "block mb-1"}`}
        >
          {label} {mandatory && <span className="text-red-600">*</span>}
        </label>
      )}

      <div
        className="flex-1 min-w-0 relative"
        title={disabled && disabledTooltip ? disabledTooltip : undefined}
      >
        <input
          type="text"
          value={inputValue}
          disabled={disabled}
          placeholder={placeholder}
          onFocus={() => {
            isFocusedRef.current = true;
            setIsOpen(true);
          }}
          onBlur={(e) => {
            const nextTarget = e.relatedTarget;
            if (!(nextTarget instanceof Node) || !wrapperRef.current?.contains(nextTarget)) {
              isFocusedRef.current = false;
              setIsOpen(false);
            }
          }}
          onClick={() => setIsOpen(true)}
          onChange={(e) => {
            setInputValue(e.target.value);
            setIsOpen(e.target.value.length > 0);
            onChange(null, null);
          }}
          onKeyDown={handleKeyDown}
          className={
            variant === "bare"
              ? `w-full bg-transparent outline-none text-sm ${
                  activeError
                    ? "text-red-600 placeholder-red-400"
                    : "text-gray-700 placeholder-gray-400"
                } ${disabled ? "cursor-not-allowed text-gray-500" : ""}`
              : `w-full border rounded px-3 py-2 text-sm transition-colors focus:outline-none focus:border-blue-400 focus:ring-blue-400 focus:ring-1 ${
                  activeError
                    ? "border-red-500 focus:ring-red-500 focus:border-red-500 bg-red-50 text-red-600"
                    : "border-gray-300 text-gray-700 placeholder-gray-400"
                } ${disabled ? "bg-gray-100 cursor-not-allowed text-gray-500" : "bg-white"}`
          }
        />

        {isOpen && !disabled && (
          <div
            className={`absolute z-50 w-full bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto animate-slide-down ${
              direction === "up" ? "bottom-full mb-1" : "mt-1"
            }`}
          >
            {renderDropdownContent()}
          </div>
        )}
        {activeError && <p className="text-red-600 text-xs mt-1">{activeError}</p>}
      </div>
    </div>
  );
}
