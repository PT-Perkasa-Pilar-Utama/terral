"use client";

import type { JSX } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  MONTH_NAMES,
  DAY_NAMES,
  toIsoDate,
  getEarliestSelectableDate,
  getTodayInJakarta,
  isDateDisabled,
} from "./date-range-utils";

export type DateRangePopoverProps = {
  viewYear: number;
  viewMonth: number;
  dateFrom: string;
  dateTo: string;
  referenceToday?: string | undefined;
  rangeError: string | null;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onDayClick: (day: number) => void;
  onDateChange: (from: string, to: string) => void;
};

export function DateRangePopover({
  viewYear,
  viewMonth,
  dateFrom,
  dateTo,
  referenceToday,
  rangeError,
  onPrevMonth,
  onNextMonth,
  onDayClick,
  onDateChange,
}: DateRangePopoverProps): JSX.Element {
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();

  const minSelectableDate = getEarliestSelectableDate(referenceToday);
  const maxSelectableDate = referenceToday ?? getTodayInJakarta();

  const getDayClassName = (
    isDisabled: boolean,
    isStartOrEnd: boolean,
    isInRange: boolean,
  ): string => {
    if (isDisabled) {
      return "text-gray-300 cursor-not-allowed opacity-40 hover:bg-transparent";
    }
    if (isStartOrEnd) {
      return "bg-blue-600 text-white font-semibold cursor-pointer";
    }
    if (isInRange) {
      return "bg-blue-50 text-blue-700 font-medium cursor-pointer";
    }
    return "text-gray-700 hover:bg-gray-100 cursor-pointer";
  };

  return (
    <div
      role="dialog"
      aria-label="Date Picker"
      data-testid="date-picker-popover"
      className="absolute left-0 top-full mt-1 z-50 bg-white border border-gray-200 rounded-md shadow-xl p-3 w-72 flex flex-col gap-2"
    >
      <div className="flex items-center justify-between px-1">
        <button
          type="button"
          onClick={onPrevMonth}
          className="p-1 hover:bg-gray-100 rounded text-gray-600 transition-colors"
          aria-label="Bulan sebelumnya"
          title="Bulan sebelumnya"
          data-testid="date-picker-prev-month"
        >
          <ChevronLeft size={16} />
          <span className="sr-only">&lt;</span>
        </button>
        <span className="font-semibold text-sm text-gray-800" data-testid="date-picker-month-label">
          {MONTH_NAMES[viewMonth]} {viewYear}
        </span>
        <button
          type="button"
          onClick={onNextMonth}
          className="p-1 hover:bg-gray-100 rounded text-gray-600 transition-colors"
          aria-label="Bulan selanjutnya"
          title="Bulan selanjutnya"
          data-testid="date-picker-next-month"
        >
          <ChevronRight size={16} />
          <span className="sr-only">&gt;</span>
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs text-gray-400 font-medium py-1">
        {DAY_NAMES.map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs" role="grid">
        {Array.from({ length: firstDayOfWeek }).map((_, i) => (
          <div key={`empty-${i}`} />
        ))}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const iso = toIsoDate(viewYear, viewMonth, day);
          const isDisabled = isDateDisabled(iso, referenceToday);
          const isStartOrEnd = iso === dateFrom || iso === dateTo;
          const isInRange = Boolean(
            dateFrom && dateTo && dateFrom < dateTo && iso > dateFrom && iso < dateTo,
          );

          return (
            <button
              key={day}
              type="button"
              disabled={isDisabled}
              aria-disabled={isDisabled}
              aria-label={`Tanggal ${day} ${MONTH_NAMES[viewMonth]} ${viewYear}`}
              data-testid={`date-picker-day-${iso}`}
              data-date={iso}
              onClick={() => onDayClick(day)}
              className={`h-8 w-8 mx-auto flex items-center justify-center rounded-full text-xs transition-colors ${getDayClassName(
                isDisabled,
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
          min={minSelectableDate}
          max={maxSelectableDate}
          onChange={(e) => onDateChange(e.target.value, dateTo)}
          className="border border-gray-200 rounded px-1.5 py-1 text-xs w-full text-gray-700 outline-none"
        />
        <span>-</span>
        <input
          type="date"
          aria-label="Tanggal Akhir"
          value={dateTo}
          min={minSelectableDate}
          max={maxSelectableDate}
          onChange={(e) => onDateChange(dateFrom, e.target.value)}
          className="border border-gray-200 rounded px-1.5 py-1 text-xs w-full text-gray-700 outline-none"
        />
      </div>

      {rangeError && (
        <div
          role="alert"
          data-testid="date-picker-error"
          className="text-xs text-red-600 font-medium px-0.5 pt-0.5"
        >
          {rangeError}
        </div>
      )}
    </div>
  );
}
