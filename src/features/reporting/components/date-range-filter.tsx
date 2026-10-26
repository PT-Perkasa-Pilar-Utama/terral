"use client";

import type { JSX } from "react";
import { useState, useRef, useEffect } from "react";
import { Calendar as CalendarIcon } from "lucide-react";
import {
  MAX_DATE_RANGE_DAYS,
  formatDisplayDate,
  parseYearMonth,
  toIsoDate,
  calculateDaysBetween,
  isDateDisabled,
  validateDateRange,
} from "./date-range-utils";
import { DateRangePopover } from "./date-range-popover";

export type DateRangeFilterProps = {
  label?: string;
  dateFrom: string; // YYYY-MM-DD
  dateTo: string; // YYYY-MM-DD
  onDateChange: (dateFrom: string, dateTo: string) => void;
  layout?: "table" | "stacked";
  referenceToday?: string | undefined; // YYYY-MM-DD (Asia/Jakarta)
};

export function DateRangeFilter({
  label = "Tanggal",
  dateFrom,
  dateTo,
  onDateChange,
  layout = "table",
  referenceToday,
}: DateRangeFilterProps): JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const initialYM = parseYearMonth(dateTo || dateFrom, referenceToday);
  const [viewYear, setViewYear] = useState(initialYM.year);
  const [viewMonth, setViewMonth] = useState(initialYM.month);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((prev) => prev - 1);
    } else {
      setViewMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((prev) => prev + 1);
    } else {
      setViewMonth((prev) => prev + 1);
    }
  };

  const handleDayClick = (day: number) => {
    const clickedDate = toIsoDate(viewYear, viewMonth, day);
    if (isDateDisabled(clickedDate, referenceToday)) {
      return;
    }

    if (!dateFrom || (dateFrom && dateTo)) {
      onDateChange(clickedDate, "");
    } else {
      onDateChange(dateFrom, clickedDate);
      const span = calculateDaysBetween(dateFrom, clickedDate);
      if (span >= 0 && span <= MAX_DATE_RANGE_DAYS) {
        setIsOpen(false);
      }
    }
  };

  const getDisplayText = (): string => {
    if (dateFrom && dateTo) {
      return `${formatDisplayDate(dateFrom)} - ${formatDisplayDate(dateTo)}`;
    }
    if (dateFrom) {
      return `${formatDisplayDate(dateFrom)} - ...`;
    }
    return "Pilih tanggal";
  };

  const rangeError = validateDateRange(dateFrom, dateTo, referenceToday);

  const triggerContent = (
    <button
      type="button"
      role="combobox"
      aria-expanded={isOpen}
      aria-haspopup="dialog"
      aria-label="Filter Tanggal"
      onClick={() => setIsOpen(!isOpen)}
      data-testid="date-range-picker-trigger"
      className="w-full flex items-center justify-between text-sm cursor-pointer select-none text-gray-700 py-1 outline-none text-left"
    >
      <span className={`font-normal ${rangeError ? "text-red-600 font-medium" : ""}`}>
        {getDisplayText()}
      </span>
      <CalendarIcon size={16} className="text-gray-500 shrink-0 ml-2" />
    </button>
  );

  const popoverContent = isOpen && (
    <DateRangePopover
      viewYear={viewYear}
      viewMonth={viewMonth}
      dateFrom={dateFrom}
      dateTo={dateTo}
      referenceToday={referenceToday}
      rangeError={rangeError}
      onPrevMonth={handlePrevMonth}
      onNextMonth={handleNextMonth}
      onDayClick={handleDayClick}
      onDateChange={onDateChange}
    />
  );

  if (layout === "stacked") {
    return (
      <div className="flex flex-col gap-1.5 min-w-[200px]" ref={containerRef}>
        <label className="text-xs font-medium text-slate-700">{label}</label>
        <div
          className={`relative border rounded px-3 py-1.5 bg-white ${rangeError ? "border-red-400 bg-red-50/10" : "border-slate-300"}`}
        >
          {triggerContent}
          {popoverContent}
        </div>
        {rangeError && !isOpen && (
          <div role="alert" className="text-xs text-red-600 font-medium">
            {rangeError}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="flex flex-col w-full text-sm bg-white"
      ref={containerRef}
      data-testid="date-range-filter-container"
    >
      <div className="flex items-stretch w-full min-h-[42px]">
        <div className="w-28 sm:w-36 px-3 sm:px-4 py-2 text-gray-700 font-medium text-xs sm:text-sm bg-gray-100/70 border-r border-gray-200 flex items-center shrink-0 select-none">
          {label}
        </div>
        <div
          className={`flex-1 relative flex items-center px-3 py-1.5 min-w-0 ${rangeError ? "bg-red-50/20" : ""}`}
        >
          {triggerContent}
          {popoverContent}
        </div>
      </div>
      {rangeError && !isOpen && (
        <div
          role="alert"
          data-testid="date-range-error-banner"
          className="px-3 py-1 text-xs text-red-600 bg-red-50 border-t border-red-100 font-medium"
        >
          {rangeError}
        </div>
      )}
    </div>
  );
}
