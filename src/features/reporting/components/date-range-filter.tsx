"use client";

import type { JSX } from "react";
import { useState, useRef, useEffect } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";

export type DateRangeFilterProps = {
  label?: string;
  dateFrom: string; // YYYY-MM-DD
  dateTo: string; // YYYY-MM-DD
  onDateChange: (dateFrom: string, dateTo: string) => void;
  layout?: "table" | "stacked";
};

import {
  MONTH_NAMES,
  DAY_NAMES,
  MAX_DATE_RANGE_DAYS,
  diffInDays,
  formatDisplayDate,
  parseYearMonth,
  toIsoDate,
} from "./date-range-utils";

export function DateRangeFilter({
  label = "Tanggal Awal",
  dateFrom,
  dateTo,
  onDateChange,
  layout = "table",
}: DateRangeFilterProps): JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const initialYM = parseYearMonth(dateFrom);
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

    if (!dateFrom || (dateFrom && dateTo)) {
      onDateChange(clickedDate, "");
    } else {
      if (clickedDate < dateFrom) {
        onDateChange(clickedDate, dateFrom);
      } else {
        onDateChange(dateFrom, clickedDate);
      }
      setIsOpen(false);
    }
  };

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();

  const getDisplayText = (): string => {
    if (dateFrom && dateTo) {
      return `${formatDisplayDate(dateFrom)} - ${formatDisplayDate(dateTo)}`;
    }
    if (dateFrom) {
      return `${formatDisplayDate(dateFrom)} - ...`;
    }
    return "Pilih tanggal";
  };

  const rangeError =
    dateFrom && dateTo
      ? (() => {
          if (dateTo < dateFrom) return "Tanggal akhir tidak boleh lebih awal dari tanggal awal";
          if (diffInDays(dateFrom, dateTo) > MAX_DATE_RANGE_DAYS)
            return `Rentang tanggal maksimal adalah ${MAX_DATE_RANGE_DAYS} hari`;
          return null;
        })()
      : null;

  const getDayClassName = (isStartOrEnd: boolean, isInRange: boolean): string => {
    if (isStartOrEnd) {
      return "bg-blue-600 text-white font-semibold";
    }
    if (isInRange) {
      return "bg-blue-50 text-blue-700 font-medium";
    }
    return "text-gray-700 hover:bg-gray-100";
  };

  const triggerContent = (
    <div
      role="button"
      tabIndex={0}
      onClick={() => setIsOpen(!isOpen)}
      className="w-full flex items-center justify-between text-sm cursor-pointer select-none text-gray-700 py-1"
    >
      <span className="font-normal">{getDisplayText()}</span>
      <CalendarIcon size={16} className="text-gray-500 shrink-0 ml-2" />
    </div>
  );

  const popoverContent = isOpen && (
    <div className="absolute left-0 top-full mt-1 z-50 bg-white border border-gray-200 rounded-md shadow-xl p-3 w-72 flex flex-col gap-2">
      <div className="flex items-center justify-between px-1">
        <button
          type="button"
          onClick={handlePrevMonth}
          className="p-1 hover:bg-gray-100 rounded text-gray-600"
          aria-label="Bulan Sebelumnya"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="font-semibold text-sm text-gray-800">
          {MONTH_NAMES[viewMonth]} {viewYear}
        </span>
        <button
          type="button"
          onClick={handleNextMonth}
          className="p-1 hover:bg-gray-100 rounded text-gray-600"
          aria-label="Bulan Berikutnya"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs text-gray-400 font-medium py-1">
        {DAY_NAMES.map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {Array.from({ length: firstDayOfWeek }).map((_, i) => (
          <div key={`empty-${i}`} />
        ))}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const iso = toIsoDate(viewYear, viewMonth, day);
          const isStartOrEnd = iso === dateFrom || iso === dateTo;
          const isInRange = Boolean(dateFrom && dateTo && iso > dateFrom && iso < dateTo);

          return (
            <button
              key={day}
              type="button"
              onClick={() => handleDayClick(day)}
              className={`h-8 w-8 mx-auto flex items-center justify-center rounded-full text-xs transition-colors ${getDayClassName(
                isStartOrEnd,
                isInRange,
              )}`}
            >
              {day}
            </button>
          );
        })}
      </div>

      <div className="border-t border-gray-100 pt-2 flex items-center gap-1.5 text-xs text-gray-500">
        <input
          type="date"
          aria-label="Tanggal Mulai"
          value={dateFrom}
          onChange={(e) => onDateChange(e.target.value, dateTo)}
          className="border border-gray-200 rounded px-1.5 py-1 text-xs w-full text-gray-700 outline-none"
        />
        <span>-</span>
        <input
          type="date"
          aria-label="Tanggal Akhir"
          value={dateTo}
          onChange={(e) => onDateChange(dateFrom, e.target.value)}
          className="border border-gray-200 rounded px-1.5 py-1 text-xs w-full text-gray-700 outline-none"
        />
      </div>

      {rangeError && <p className="text-xs text-red-600">{rangeError}</p>}
    </div>
  );

  if (layout === "stacked") {
    return (
      <div className="flex flex-col gap-1.5 min-w-[200px]" ref={containerRef}>
        <label className="text-xs font-medium text-slate-700">{label}</label>
        <div className="relative border border-slate-300 rounded px-3 py-1.5 bg-white">
          {triggerContent}
          {popoverContent}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-stretch w-full min-h-[42px] text-sm bg-white" ref={containerRef}>
      <div className="w-28 sm:w-36 px-3 sm:px-4 py-2 text-gray-700 font-medium text-xs sm:text-sm bg-gray-100/70 border-r border-gray-200 flex items-center shrink-0 select-none">
        {label}
      </div>
      <div className="flex-1 relative flex items-center px-3 py-1.5 min-w-0">
        {triggerContent}
        {popoverContent}
      </div>
    </div>
  );
}
