"use client";

import type { JSX } from "react";
import { Input } from "@/components/input";
import type { DateRangeFilter } from "@/hooks/use-date-range-filter";

export type DateRangeField = {
  label: string;
  filter: DateRangeFilter;
};

type DateRangeRowsProps = {
  ranges: DateRangeField[];
};

/** One row per date range: a checkbox that switches the range on, then its from and to dates. */
export function DateRangeRows({ ranges }: DateRangeRowsProps): JSX.Element {
  return (
    <div className="flex flex-col gap-3 bg-white w-full">
      {ranges.map(({ label, filter }) => (
        <div key={label} className="flex flex-col sm:flex-row sm:items-center gap-2">
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 whitespace-nowrap sm:w-44 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={filter.isActive}
              onChange={(e) => filter.setActive(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 accent-blue-600"
            />
            {label}
          </label>
          <div className="flex items-center gap-2 w-full sm:w-auto min-w-0">
            <div className="flex-1 min-w-0 sm:w-36">
              <Input
                type="date"
                aria-label={`${label} dari`}
                value={filter.from}
                disabled={!filter.isActive}
                onChange={(e) => filter.setFrom(e.target.value)}
                className="text-sm w-full"
              />
            </div>
            <span className="text-gray-400 shrink-0">-</span>
            <div className="flex-1 min-w-0 sm:w-36">
              <Input
                type="date"
                aria-label={`${label} sampai`}
                value={filter.to}
                disabled={!filter.isActive}
                onChange={(e) => filter.setTo(e.target.value)}
                className="text-sm w-full"
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
