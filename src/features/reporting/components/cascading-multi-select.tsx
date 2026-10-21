"use client";

import React, { useState, useEffect, useRef } from "react";
import { ChevronDown, X, Search, Check } from "lucide-react";

export type FilterOption = {
  id: string;
  name: string;
};

export type CascadingFilterSelectProps = {
  label: string;
  allLabel?: string;
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  fetcher: (searchQuery: string) => Promise<FilterOption[]>;
  isDisabled?: boolean;
  disabledTooltip?: string;
};

export function CascadingFilterSelect({
  label,
  allLabel = "Semua",
  selectedIds,
  onChange,
  fetcher,
  isDisabled = false,
  disabledTooltip = "Pilih filter induk terlebih dahulu",
}: CascadingFilterSelectProps): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [options, setOptions] = useState<FilterOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Keep a stable ref to the latest fetcher to avoid triggering the
  // options-fetch effect on every parent re-render (inline arrow functions
  // create a new reference each render).
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  // Cache loaded options so the badge text stays correct after the dropdown
  // is closed (selectedIds.length vs options.length comparison is accurate
  // only while options are populated).
  const cachedOptionsRef = useRef<FilterOption[]>([]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isOpen || isDisabled) return;

    let isMounted = true;
    setIsLoading(true);

    const timer = setTimeout(() => {
      void (async () => {
        try {
          const res = await fetcherRef.current(search);
          if (isMounted) {
            const safeRes = res ?? [];
            setOptions(safeRes);
            cachedOptionsRef.current = safeRes;
            setIsLoading(false);
          }
        } catch {
          if (isMounted) {
            setOptions([]);
            setIsLoading(false);
          }
        }
      })();
    }, 250);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
    // fetcherRef is intentionally excluded — it is a ref, not a reactive value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, search, isDisabled]);

  const handleToggleSelect = (id: string) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const handleClearAll = () => onChange([]);

  const handleSelectAll = () => {
    onChange([]);
    setIsOpen(false);
  };

  const getBadgeText = (): string | null => {
    if (selectedIds.length === 0) return null;
    if (selectedIds.length === 1) return "(SATU)";
    // Use the cache so the "(SEMUA)" badge stays correct after dropdown closes.
    const knownTotal = cachedOptionsRef.current.length;
    if (knownTotal > 0 && selectedIds.length === knownTotal) return "(SEMUA)";
    return "(BEBERAPA)";
  };

  const getDisplayText = (): string => {
    if (selectedIds.length === 0) return allLabel;
    if (selectedIds.length === 1) {
      const selectedItem =
        options.find((o) => o.id === selectedIds[0]) ??
        cachedOptionsRef.current.find((o) => o.id === selectedIds[0]);
      return selectedItem ? selectedItem.name : "1 Dipilih";
    }
    return `${selectedIds.length} Dipilih`;
  };

  const renderOptionsContent = () => {
    if (isLoading) {
      return <div className="p-3 text-center text-xs text-slate-400">Memuat opsi...</div>;
    }
    if (options.length === 0) {
      return <div className="p-3 text-center text-xs text-slate-400">Data tidak ditemukan</div>;
    }
    return options.map((option) => {
      const isSelected = selectedIds.includes(option.id);
      return (
        <button
          key={option.id}
          type="button"
          onClick={() => handleToggleSelect(option.id)}
          className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded transition-colors ${
            isSelected
              ? "bg-primary/10 text-primary font-medium"
              : "text-slate-700 hover:bg-slate-50"
          }`}
        >
          <span className="truncate pr-2">{option.name}</span>
          {isSelected && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
        </button>
      );
    });
  };

  const badgeText = getBadgeText();

  return (
    <div className="flex flex-col gap-1.5 min-w-[200px]" ref={containerRef}>
      <label className="text-xs font-medium text-slate-700">{label}</label>

      <div className="relative">
        <button
          type="button"
          disabled={isDisabled}
          title={isDisabled ? disabledTooltip : undefined}
          onClick={() => setIsOpen(!isOpen)}
          className={`w-full flex items-center justify-between border rounded-md px-3 py-1.5 text-sm bg-white transition-colors cursor-pointer ${
            isDisabled
              ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
              : "border-slate-300 hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20"
          }`}
        >
          <div className="flex items-center gap-1.5 truncate pr-2">
            <span
              className={selectedIds.length === 0 ? "text-slate-500" : "text-slate-800 font-medium"}
            >
              {getDisplayText()}
            </span>
            {badgeText && (
              <span className="text-[10px] font-semibold text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                {badgeText}
              </span>
            )}
          </div>
          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        {isOpen && !isDisabled && (
          <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-md shadow-lg z-30 max-h-64 flex flex-col w-72">
            <div className="p-2 border-b border-slate-100 flex items-center gap-2">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                placeholder="Cari..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full text-sm border-none bg-transparent focus:outline-none text-slate-800"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="overflow-y-auto flex-1 p-1">
              <button
                type="button"
                onClick={handleSelectAll}
                className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50 rounded"
              >
                <span>{allLabel}</span>
                {selectedIds.length === 0 && <Check className="w-3.5 h-3.5 text-primary" />}
              </button>

              <div className="h-px bg-slate-100 my-1" />

              {renderOptionsContent()}
            </div>

            {selectedIds.length > 0 && (
              <div className="p-2 border-t border-slate-100 bg-slate-50 flex justify-between items-center text-xs">
                <span className="text-slate-500">{selectedIds.length} terpilih</span>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="text-red-600 hover:underline font-medium"
                >
                  Reset
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
