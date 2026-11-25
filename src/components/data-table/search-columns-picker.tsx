"use client";

import type { JSX } from "react";
import type { ColumnSearch } from "@/hooks/use-column-search";

type SearchColumnsPickerProps = {
  columnSearch: ColumnSearch;
  label?: string;
};

/** Checkbox group that scopes a list's search box to the ticked columns. */
export function SearchColumnsPicker({
  columnSearch,
  label = "Cari di kolom:",
}: SearchColumnsPickerProps): JSX.Element {
  return (
    <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <legend className="sr-only">{label}</legend>
      <span aria-hidden="true" className="text-sm font-medium text-slate-600">
        {label}
      </span>
      {columnSearch.options.map((option) => {
        const checked = columnSearch.selected.includes(option.key);
        const isLastChecked = checked && columnSearch.selected.length === 1;
        return (
          <label
            key={option.key}
            title={isLastChecked ? "Minimal satu kolom harus dipilih" : undefined}
            className="inline-flex items-center gap-1.5 text-sm text-slate-700"
          >
            <input
              type="checkbox"
              checked={checked}
              disabled={isLastChecked}
              onChange={() => columnSearch.toggle(option.key)}
              className="h-4 w-4 rounded border-gray-300 accent-blue-600"
            />
            {option.label}
          </label>
        );
      })}
    </fieldset>
  );
}
