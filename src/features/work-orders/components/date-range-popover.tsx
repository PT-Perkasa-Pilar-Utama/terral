"use client";

import { useEffect, useRef, useState } from "react";
import type { JSX } from "react";
import { Calendar, ChevronDown } from "lucide-react";
import { DateRangeRows } from "./date-range-rows";
import type { DateRangeField } from "./date-range-rows";

type DateRangePopoverProps = {
  ranges: DateRangeField[];
};

/** Compact trigger button that opens a floating popover containing multi-date range filters. */
export function DateRangePopover({ ranges }: DateRangePopoverProps): JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeCount = ranges.filter((item) => item.filter.isActive).length;

  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent): void {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative w-full sm:w-auto">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex items-center justify-between sm:justify-start gap-2 h-10 px-3 rounded-lg border text-sm font-medium transition-colors w-full sm:w-auto ${
          activeCount > 0
            ? "border-blue-300 bg-blue-50/70 text-blue-700 hover:bg-blue-50"
            : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
        }`}
      >
        <span className="flex items-center gap-2 whitespace-nowrap">
          <Calendar className="h-4 w-4 shrink-0" />
          <span>Filter Tanggal</span>
          {activeCount > 0 && (
            <span className="inline-flex items-center justify-center rounded-full bg-blue-600 px-1.5 py-0.5 text-xs font-semibold leading-none text-white">
              {activeCount}
            </span>
          )}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Filter Rentang Tanggal"
          className="absolute left-0 top-full z-30 mt-2 w-[min(calc(100vw-2rem),22rem)] sm:w-max rounded-lg border border-gray-200 bg-white p-4 shadow-lg"
        >
          <div className="mb-3 flex items-center justify-between gap-6 border-b border-gray-100 pb-2">
            <span className="whitespace-nowrap text-xs font-semibold uppercase tracking-wide text-gray-500">
              Filter Rentang Tanggal
            </span>
            <span className="whitespace-nowrap text-xs text-gray-400">{activeCount} aktif</span>
          </div>
          <DateRangeRows ranges={ranges} />
        </div>
      )}
    </div>
  );
}
