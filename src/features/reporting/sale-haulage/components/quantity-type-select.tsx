"use client";

import React from "react";

export type QuantityType = "all" | "loading" | "unloading";

export type QuantityTypeSelectProps = {
  value: QuantityType;
  onChange: (value: QuantityType) => void;
  isDisabled?: boolean;
};

export function QuantityTypeSelect({
  value,
  onChange,
  isDisabled = false,
}: QuantityTypeSelectProps): React.JSX.Element {
  return (
    <div className="flex flex-col gap-1.5 min-w-[180px]">
      <label className="text-xs font-medium text-slate-700">Jenis Kuantitas</label>
      <select
        value={value}
        disabled={isDisabled}
        onChange={(e) => onChange(e.target.value as QuantityType)}
        className={`w-full border rounded-md px-3 py-1.5 text-sm bg-white transition-colors cursor-pointer ${
          isDisabled
            ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
            : "border-slate-300 hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 text-slate-800"
        }`}
      >
        <option value="all">SEMUA JENIS</option>
        <option value="loading">QTY LOADING</option>
        <option value="unloading">QTY UNLOADING</option>
      </select>
    </div>
  );
}
