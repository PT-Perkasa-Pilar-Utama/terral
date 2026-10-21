"use client";

import type { JSX } from "react";
import React, { useState, useEffect, useRef } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from "lucide-react";
import { getJakartaDate, getReportingDateBounds } from "../utils/date-helpers";

const DAY_NAMES = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

type ReportDatePickerPopoverProps = {
  label: string;
  value: string; // ISO format "YYYY-MM-DD"
  onChange: (dateStr: string) => void;
  minDate?: string;
  maxDate?: string;
};

function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  const yyyy = parts[0];
  const mm = parts[1];
  const dd = parts[2];
  if (!yyyy || !mm || !dd) return dateStr;
  return `${dd}/${mm}/${yyyy.slice(2)}`;
}

export function ReportDatePickerPopover({
  label,
  value,
  onChange,
  minDate,
  maxDate,
}: ReportDatePickerPopoverProps): JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const initialDate = value ? new Date(value) : getJakartaDate();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [tempSelectedDate, setTempSelectedDate] = useState(value);

  useEffect(() => {
    setTempSelectedDate(value);
    if (value) {
      const parts = value.split("-").map(Number);
      const y = parts[0];
      const m = parts[1];
      if (y !== undefined && m !== undefined && !Number.isNaN(y) && !Number.isNaN(m)) {
        setViewYear(y);
        setViewMonth(m - 1);
      }
    }
  }, [value]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleToggle = () => {
    if (!isOpen) {
      setTempSelectedDate(value);
      if (value) {
        const parts = value.split("-").map(Number);
        const y = parts[0];
        const m = parts[1];
        if (y !== undefined && m !== undefined && !Number.isNaN(y) && !Number.isNaN(m)) {
          setViewYear(y);
          setViewMonth(m - 1);
        }
      }
    }
    setIsOpen(!isOpen);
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

  const handleSelectDay = (dayStr: string) => {
    setTempSelectedDate(dayStr);
  };

  const handleApply = () => {
    if (tempSelectedDate) {
      onChange(tempSelectedDate);
    }
    setIsOpen(false);
  };

  const handleCancel = () => {
    setTempSelectedDate(value);
    setIsOpen(false);
  };

  const renderCalendarDays = () => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const lastDay = new Date(viewYear, viewMonth + 1, 0);

    let startDayOffset = firstDay.getDay() - 1;
    if (startDayOffset === -1) startDayOffset = 6;

    const daysInMonth = lastDay.getDate();
    const days: JSX.Element[] = [];

    const prevMonthLastDay = new Date(viewYear, viewMonth, 0).getDate();
    for (let i = startDayOffset - 1; i >= 0; i--) {
      const prevDay = prevMonthLastDay - i;
      days.push(
        <div
          key={`prev-${prevDay}`}
          className="h-9 flex items-center justify-center text-xs text-slate-300"
        >
          {prevDay}
        </div>,
      );
    }

    const bounds = getReportingDateBounds("");
    const effectiveMin = minDate || bounds.minAllowedDate;
    const effectiveMax = maxDate || bounds.maxAllowedDate;

    for (let d = 1; d <= daysInMonth; d++) {
      const currentFormatted = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const isSelected = tempSelectedDate === currentFormatted;
      const isDisabled = currentFormatted < effectiveMin || currentFormatted > effectiveMax;

      let dayClass =
        "h-9 w-9 flex items-center justify-center text-xs rounded-lg transition-colors";
      if (isSelected) {
        dayClass += " bg-blue-600 text-white font-semibold shadow-sm";
      } else if (isDisabled) {
        dayClass += " text-slate-300 cursor-not-allowed bg-transparent";
      } else {
        dayClass += " text-slate-800 hover:bg-slate-100 font-medium cursor-pointer";
      }

      days.push(
        <button
          key={d}
          type="button"
          aria-label={`Tanggal ${d} ${MONTH_NAMES[viewMonth]} ${viewYear}`}
          disabled={isDisabled}
          onClick={() => handleSelectDay(currentFormatted)}
          className={dayClass}
        >
          {d}
        </button>,
      );
    }

    const totalCells = days.length;
    const remainingCells = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
    for (let i = 1; i <= remainingCells; i++) {
      days.push(
        <div
          key={`next-${i}`}
          className="h-9 flex items-center justify-center text-xs text-slate-300"
        >
          {i}
        </div>,
      );
    }

    return days;
  };

  return (
    <div className="relative inline-block text-left w-full" ref={containerRef}>
      <button
        type="button"
        aria-label={label}
        onClick={handleToggle}
        className="w-full flex items-center justify-between border border-slate-200 rounded-md px-3 py-2 bg-white text-sm text-slate-800 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
      >
        <span>{formatDisplayDate(value) || "Pilih Tanggal"}</span>
        <CalendarIcon className="w-4 h-4 text-slate-400 shrink-0" />
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full mt-1 w-80 bg-white border border-slate-200 rounded-lg shadow-xl z-50 overflow-hidden">
          <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex items-center justify-between">
            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">FILTER</span>
            <button
              type="button"
              aria-label="Tutup"
              onClick={handleCancel}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">{label}</label>
              <div className="flex items-center justify-between border border-slate-200 rounded-md px-3 py-2 text-sm bg-slate-50 text-slate-700">
                <span>{formatDisplayDate(tempSelectedDate) || "DD/MM/YY"}</span>
                <CalendarIcon className="w-4 h-4 text-slate-400" />
              </div>
            </div>

            <div className="border border-slate-200 rounded-lg p-3 bg-white">
              <div className="flex items-center justify-between mb-3 px-1">
                <button
                  type="button"
                  aria-label="Bulan sebelumnya"
                  onClick={handlePrevMonth}
                  className="p-1 hover:bg-slate-100 rounded-md text-slate-700 cursor-pointer flex items-center"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="sr-only">&lt;</span>
                </button>
                <span className="text-sm font-semibold text-slate-800">
                  {MONTH_NAMES[viewMonth]} {viewYear}
                </span>
                <button
                  type="button"
                  aria-label="Bulan selanjutnya"
                  onClick={handleNextMonth}
                  className="p-1 hover:bg-slate-100 rounded-md text-slate-700 cursor-pointer flex items-center"
                >
                  <ChevronRight className="w-4 h-4" />
                  <span className="sr-only">&gt;</span>
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center mb-1">
                {DAY_NAMES.map((day) => (
                  <span key={day} className="text-xs font-medium text-slate-400">
                    {day}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1 text-center">{renderCalendarDays()}</div>

              <div className="mt-4 flex justify-end items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-4 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleApply}
                  className="px-4 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors shadow-sm cursor-pointer"
                >
                  Pilih Tanggal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
