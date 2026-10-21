"use client";

import type { JSX } from "react";
import { useState, useRef, useEffect } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import {
  MONTH_NAMES,
  DAY_NAMES,
  formatDisplayDate,
  getReportingDateBounds,
  validateDateRange,
} from "../utils/date-helpers";

type ReportDateRangePickerProps = {
  dateFrom: string;
  setDateFrom: (d: string) => void;
  dateTo: string;
  setDateTo: (d: string) => void;
};

export function ReportDateRangePicker({
  dateFrom,
  setDateFrom,
  dateTo,
  setDateTo,
}: ReportDateRangePickerProps): JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Parse tanggal awal untuk tampilan kalender
  const initialDate = dateFrom ? new Date(dateFrom) : new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  // State sementara saat popover terbuka
  const [tempFrom, setTempFrom] = useState(dateFrom);
  const [tempTo, setTempTo] = useState(dateTo);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleOpen = () => {
    setTempFrom(dateFrom);
    setTempTo(dateTo);
    if (dateFrom) {
      const parts = dateFrom.split("-").map(Number);
      if (parts[0] && parts[1]) {
        setViewYear(parts[0]);
        setViewMonth(parts[1] - 1);
      }
    }
    setIsOpen(true);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (formattedDate: string) => {
    if (!tempFrom || (tempFrom && tempTo)) {
      setTempFrom(formattedDate);
      setTempTo("");
    } else if (formattedDate < tempFrom) {
      setTempFrom(formattedDate);
      setTempTo(tempFrom);
    } else {
      setTempTo(formattedDate);
    }
  };

  const handleApply = () => {
    if (tempFrom) setDateFrom(tempFrom);
    if (tempTo) setDateTo(tempTo);
    setIsOpen(false);
  };

  const handleCancel = () => {
    setTempFrom(dateFrom);
    setTempTo(dateTo);
    setIsOpen(false);
  };

  let displayRange = "Pilih Tanggal";
  if (dateFrom && dateTo) {
    displayRange = `${formatDisplayDate(dateFrom)} - ${formatDisplayDate(dateTo)}`;
  } else if (dateFrom) {
    displayRange = `${formatDisplayDate(dateFrom)} - ...`;
  }

  const errorMessage = validateDateRange(tempFrom, tempTo);

  const renderDays = () => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const lastDay = new Date(viewYear, viewMonth + 1, 0);

    let startOffset = firstDay.getDay() - 1;
    if (startOffset === -1) startOffset = 6;

    const daysInMonth = lastDay.getDate();
    const prevMonthLastDay = new Date(viewYear, viewMonth, 0).getDate();
    const cells: JSX.Element[] = [];

    // Hari dari bulan sebelumnya
    for (let i = startOffset - 1; i >= 0; i--) {
      const prevDay = prevMonthLastDay - i;
      cells.push(
        <div
          key={`prev-${prevDay}`}
          className="h-8 flex items-center justify-center text-xs text-gray-300"
        >
          {prevDay}
        </div>,
      );
    }

    const { minAllowedDate, maxAllowedDate } = getReportingDateBounds();

    // Hari bulan berjalan
    for (let d = 1; d <= daysInMonth; d++) {
      const currentFormatted = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const isStartOrEnd = currentFormatted === tempFrom || currentFormatted === tempTo;
      const isInRange = Boolean(
        tempFrom && tempTo && currentFormatted > tempFrom && currentFormatted < tempTo,
      );
      const isDisabled = currentFormatted < minAllowedDate || currentFormatted > maxAllowedDate;

      let styleClass =
        "h-8 w-8 mx-auto flex items-center justify-center rounded-full text-xs transition-colors";
      if (isStartOrEnd) {
        styleClass += " bg-blue-600 text-white font-semibold shadow-sm";
      } else if (isInRange) {
        styleClass += " bg-blue-50 text-blue-700 font-medium";
      } else if (isDisabled) {
        styleClass += " text-gray-300 cursor-not-allowed";
      } else {
        styleClass += " text-gray-700 hover:bg-gray-100 cursor-pointer";
      }

      cells.push(
        <button
          key={d}
          type="button"
          disabled={isDisabled}
          onClick={() => handleSelectDay(currentFormatted)}
          className={styleClass}
        >
          {d}
        </button>,
      );
    }

    // Hari dari bulan berikutnya
    const totalCells = cells.length;
    const remainingCells = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
    for (let i = 1; i <= remainingCells; i++) {
      cells.push(
        <div
          key={`next-${i}`}
          className="h-8 flex items-center justify-center text-xs text-gray-300"
        >
          {i}
        </div>,
      );
    }

    return cells;
  };

  return (
    <div className="flex items-stretch w-full min-h-[38px] text-sm bg-white" ref={containerRef}>
      <div className="w-28 sm:w-32 px-3 py-2 text-gray-700 font-medium text-xs bg-gray-100/70 border border-r-0 border-gray-300 rounded-l-md flex items-center shrink-0 select-none">
        Tanggal Awal
      </div>

      <div className="relative flex-1">
        <button
          type="button"
          onClick={handleOpen}
          className="flex h-full w-full items-center justify-between rounded-r-md border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-700 shadow-sm hover:bg-gray-50 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          <span>{displayRange}</span>
          <CalendarIcon className="h-4 w-4 text-gray-500 shrink-0" />
        </button>

        {isOpen && (
          <div className="absolute left-0 top-full mt-1 z-50 bg-white border border-gray-200 rounded-md shadow-xl p-4 w-72 flex flex-col gap-3">
            <div className="flex items-center justify-between px-1">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-1 hover:bg-gray-100 rounded text-gray-600 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-semibold text-sm text-gray-800">
                {MONTH_NAMES[viewMonth]} {viewYear}
              </span>
              <button
                type="button"
                onClick={handleNextMonth}
                className="p-1 hover:bg-gray-100 rounded text-gray-600 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-xs text-gray-400 font-medium">
              {DAY_NAMES.map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">{renderDays()}</div>

            {errorMessage && (
              <p className="text-[11px] text-red-600 font-medium text-center">{errorMessage}</p>
            )}

            <div className="flex justify-end items-center gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={handleCancel}
                className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleApply}
                disabled={Boolean(errorMessage)}
                className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 rounded-md transition-colors shadow-sm cursor-pointer"
              >
                Pilih Tanggal
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
