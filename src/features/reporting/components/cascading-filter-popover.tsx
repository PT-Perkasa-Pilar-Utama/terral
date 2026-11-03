"use client";

import type { JSX } from "react";
import { ChevronUp, X, Search, Check, Loader2 } from "lucide-react";
import type { FilterOption } from "./cascading-multi-select";

export type CascadingFilterPopoverProps = {
  label?: string;
  allLabel: string;
  selectedIds: string[];
  search: string;
  setSearch: (val: string) => void;
  options: FilterOption[];
  isLoading: boolean;
  resolveOptionName: (id: string) => string;
  onToggleSelect: (id: string) => void;
  onRemoveItem: (id: string) => void;
  onSelectAll: () => void;
  onClose: () => void;
};

export function CascadingFilterPopover({
  allLabel,
  selectedIds,
  search,
  setSearch,
  options,
  isLoading,
  resolveOptionName,
  onToggleSelect,
  onRemoveItem,
  onSelectAll,
  onClose,
}: CascadingFilterPopoverProps): JSX.Element {
  return (
    <div
      data-testid="cascading-filter-popover"
      className="absolute left-0 top-full mt-1 z-50 w-full min-w-[280px] bg-white border border-gray-200 rounded-md shadow-xl flex flex-col"
    >
      <div className="px-4 py-2 flex flex-wrap items-center gap-1.5 min-h-[38px]">
        {selectedIds.length === 0 ? (
          <span className="text-xs text-gray-400 italic">Belum ada pilihan</span>
        ) : (
          selectedIds.map((id) => (
            <span
              key={id}
              className="inline-flex items-center gap-1 bg-blue-50 border border-blue-200 text-blue-600 rounded-full px-2.5 py-0.5 text-xs font-medium max-w-[200px]"
            >
              <span className="truncate">{resolveOptionName(id)}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveItem(id);
                }}
                className="hover:text-blue-800 shrink-0 cursor-pointer"
                aria-label={`Hapus ${resolveOptionName(id)}`}
              >
                <X size={12} />
              </button>
            </span>
          ))
        )}
        <button
          type="button"
          onClick={onClose}
          className="ml-auto text-gray-400 hover:text-gray-600 p-0.5 cursor-pointer"
          aria-label="Tutup"
        >
          <ChevronUp size={16} />
        </button>
      </div>

      <div className="border-t border-gray-200 px-4 py-2.5 flex items-center gap-2">
        <input
          type="text"
          placeholder="Cari"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full text-sm outline-none text-gray-700 placeholder:text-gray-400 bg-transparent"
          autoFocus
        />
        <Search size={16} className="text-gray-400 shrink-0" />
      </div>

      <div className="border-t border-gray-200 max-h-56 overflow-y-auto divide-y divide-gray-100">
        <div
          role="button"
          tabIndex={0}
          data-testid="filter-option-all"
          onClick={onSelectAll}
          className="px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer flex items-center justify-between font-medium"
        >
          <span>{allLabel}</span>
          {selectedIds.length === 0 && <Check size={14} className="text-blue-600" />}
        </div>

        {(() => {
          if (isLoading) {
            return (
              <div className="p-4 text-center text-xs text-gray-400 flex items-center justify-center gap-2">
                <Loader2 size={14} className="animate-spin text-gray-400" /> Memuat data...
              </div>
            );
          }
          if (options.length === 0) {
            return (
              <div className="p-4 text-center text-xs text-gray-400">Data tidak ditemukan</div>
            );
          }
          return options.map((option) => {
            const isSelected = selectedIds.includes(option.id);
            return (
              <div
                key={option.id}
                role="button"
                tabIndex={0}
                data-testid="filter-option"
                onClick={() => onToggleSelect(option.id)}
                className={`px-4 py-2.5 text-sm cursor-pointer flex items-center justify-between transition-colors ${
                  isSelected
                    ? "bg-blue-50/60 text-blue-700 font-medium"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                <span className="truncate pr-2">{option.name}</span>
                {isSelected && <Check size={14} className="text-blue-600 shrink-0" />}
              </div>
            );
          });
        })()}
      </div>
    </div>
  );
}
