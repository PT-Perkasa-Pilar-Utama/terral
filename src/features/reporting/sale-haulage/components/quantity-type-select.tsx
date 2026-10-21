"use client";

import type { JSX } from "react";
import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";

export type QuantityType = "all" | "loading" | "unloading";

export type QuantityTypeSelectProps = {
  value: QuantityType;
  onChange: (value: QuantityType) => void;
  isDisabled?: boolean;
  disabledTooltip?: string;
  layout?: "table" | "stacked";
};

const OPTIONS: { value: QuantityType; label: string }[] = [
  { value: "all", label: "Semua Jenis" },
  { value: "loading", label: "Qty Loading" },
  { value: "unloading", label: "Qty Unloading" },
];

export function QuantityTypeSelect({
  value,
  onChange,
  isDisabled = false,
  disabledTooltip = "Pilih Pelanggan terlebih dahulu",
  layout = "table",
}: QuantityTypeSelectProps): JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOption = OPTIONS.find((o) => o.value === value);
  const isDefault = value === "all";

  const triggerContent = (
    <div
      role="button"
      tabIndex={isDisabled ? -1 : 0}
      title={isDisabled ? disabledTooltip : undefined}
      onClick={() => {
        if (!isDisabled) setIsOpen(!isOpen);
      }}
      className={`w-full flex items-center justify-between gap-1.5 min-h-[30px] text-sm select-none ${
        isDisabled ? "text-gray-400 cursor-not-allowed" : "text-gray-700 cursor-pointer"
      }`}
    >
      <div className="flex items-center min-w-0 flex-1">
        {isDefault ? (
          <span className="text-gray-400 font-normal">{selectedOption?.label}</span>
        ) : (
          <span className="text-gray-700 font-medium truncate">{selectedOption?.label}</span>
        )}
      </div>
      <ChevronDown size={16} className="text-gray-400 shrink-0" />
    </div>
  );

  const dropdownMenu = isOpen && !isDisabled && (
    <div className="absolute left-0 top-full mt-1 z-50 w-full min-w-[180px] bg-white border border-gray-200 rounded-md shadow-xl py-1 flex flex-col">
      {OPTIONS.map((opt) => {
        const isSelected = opt.value === value;
        return (
          <div
            key={opt.value}
            role="button"
            tabIndex={0}
            onClick={() => {
              onChange(opt.value);
              setIsOpen(false);
            }}
            className={`px-4 py-2.5 text-sm cursor-pointer flex items-center justify-between transition-colors ${
              isSelected
                ? "bg-blue-50/60 text-blue-700 font-medium"
                : "text-gray-700 hover:bg-gray-50"
            }`}
          >
            <span>{opt.label}</span>
            {isSelected && <Check size={14} className="text-blue-600 shrink-0" />}
          </div>
        );
      })}
    </div>
  );

  if (layout === "stacked") {
    return (
      <div className="flex flex-col gap-1.5 min-w-[180px]" ref={containerRef}>
        <label className="text-xs font-medium text-slate-700">Jenis Kuantitas</label>
        <div
          className={`relative border rounded-md px-3 py-1.5 transition-colors ${
            isDisabled
              ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
              : "bg-white border-slate-300 hover:border-slate-400"
          }`}
        >
          {triggerContent}
          {dropdownMenu}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex items-stretch w-full min-h-[42px] text-sm ${
        isDisabled ? "bg-gray-50/50" : "bg-white"
      }`}
      ref={containerRef}
    >
      <div className="w-28 sm:w-36 px-3 sm:px-4 py-2 text-gray-700 font-medium text-xs sm:text-sm bg-gray-100/70 border-r border-gray-200 flex items-center shrink-0 select-none">
        Jenis Kuantitas
      </div>
      <div className="flex-1 relative flex items-center px-3 py-1.5 min-w-0">
        {triggerContent}
        {dropdownMenu}
      </div>
    </div>
  );
}
