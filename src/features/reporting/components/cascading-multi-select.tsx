"use client";

import type { JSX } from "react";
import { useState, useEffect, useRef } from "react";
import { ChevronDown, X } from "lucide-react";
import { CascadingFilterPopover } from "./cascading-filter-popover";
import { selectsAllOptions, toFilterSlug } from "./cascading-select-utils";
import type { FilterOptionItem } from "@/modules/reporting/filter-options/filter-options.schema";

export type FilterOption = FilterOptionItem;

export type CascadingFilterSelectProps = {
  label: string;
  allLabel?: string;
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  fetcher: (searchQuery: string) => Promise<FilterOption[]>;
  isDisabled?: boolean;
  disabledTooltip?: string;
  layout?: "table" | "stacked";
  initialOptions?: FilterOption[];
};

export function CascadingFilterSelect({
  label,
  allLabel = "Semua",
  selectedIds,
  onChange,
  fetcher,
  isDisabled = false,
  disabledTooltip = "Pilih filter induk terlebih dahulu",
  layout = "table",
  initialOptions,
}: CascadingFilterSelectProps): JSX.Element {
  const filterSlug = toFilterSlug(label);
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [options, setOptions] = useState<FilterOption[]>(() => initialOptions ?? []);
  const [isLoading, setIsLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const cachedOptionsRef = useRef<FilterOption[]>(initialOptions ?? []);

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
    let isMounted = true;
    if (selectedIds.length > 0 && options.length === 0 && !isDisabled) {
      void (async () => {
        try {
          const res = await fetcherRef.current("");
          if (isMounted && res) {
            setOptions(res);
            cachedOptionsRef.current = res;
          }
        } catch {
          // ignore
        }
      })();
    }
    return () => {
      isMounted = false;
    };
  }, [selectedIds.length, options.length, isDisabled]);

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
    }, 200);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [isOpen, search, isDisabled]);

  useEffect(() => {
    if (initialOptions && initialOptions.length > 0) {
      setOptions((prev) => {
        const map = new Map<string, FilterOption>();
        for (const opt of initialOptions) map.set(opt.id, opt);
        for (const opt of prev) map.set(opt.id, opt);
        const merged = Array.from(map.values());
        cachedOptionsRef.current = merged;
        return merged;
      });
    }
  }, [initialOptions]);

  const handleToggleSelect = (id: string) => {
    const next = selectedIds.includes(id)
      ? selectedIds.filter((item) => item !== id)
      : [...selectedIds, id];

    // Picking every listed option applies no filter, so it is the same as
    // choosing "Semua" and must not narrow the dependent filters.
    if (!isLoading && selectsAllOptions(options, next, search)) {
      onChange([]);
      return;
    }

    onChange(next);
  };

  const handleRemoveItem = (id: string) => onChange(selectedIds.filter((item) => item !== id));

  const handleSelectAll = () => {
    onChange([]);
    setIsOpen(false);
  };

  const resolveOptionName = (id: string): string => {
    const found =
      options.find((o) => o.id === id) ??
      cachedOptionsRef.current.find((o) => o.id === id) ??
      initialOptions?.find((o) => o.id === id);
    return found ? found.name : id;
  };

  const badgeText = selectedIds.length === 1 ? "(SATU)" : `(BEBERAPA / ${allLabel.toUpperCase()})`;
  const firstId = selectedIds[0];
  const firstItemName = firstId ? resolveOptionName(firstId) : "";

  const triggerContent = (
    <div
      role="button"
      tabIndex={isDisabled ? -1 : 0}
      aria-disabled={isDisabled}
      data-testid={`filter-${filterSlug}-trigger`}
      title={isDisabled ? disabledTooltip : undefined}
      onClick={() => {
        if (!isDisabled) setIsOpen(!isOpen);
      }}
      className={`w-full flex items-center justify-between gap-1.5 min-h-[30px] text-sm select-none ${
        isDisabled ? "text-gray-400 cursor-not-allowed" : "text-gray-700 cursor-pointer"
      }`}
    >
      <div className="flex items-center gap-1.5 flex-wrap min-w-0 flex-1">
        {selectedIds.length === 0 || !firstId ? (
          <span className="text-gray-400 font-normal">{allLabel}</span>
        ) : (
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1 bg-blue-50 border border-blue-200 text-blue-600 rounded-full px-2.5 py-0.5 text-xs font-medium max-w-[140px]">
              <span className="truncate">{firstItemName}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleRemoveItem(firstId);
                }}
                className="hover:text-blue-800 shrink-0 cursor-pointer"
                aria-label={`Hapus ${firstItemName}`}
              >
                <X size={12} />
              </button>
            </span>

            {selectedIds.length > 1 && (
              <span className="w-5 h-5 rounded-full bg-gray-200 text-gray-700 text-xs font-medium flex items-center justify-center shrink-0">
                {selectedIds.length}
              </span>
            )}
          </div>
        )}
        <span className="sr-only">{badgeText}</span>
      </div>
      <ChevronDown size={16} className="text-gray-400 shrink-0" />
    </div>
  );

  const popover = isOpen && !isDisabled && (
    <CascadingFilterPopover
      label={label}
      allLabel={allLabel}
      selectedIds={selectedIds}
      search={search}
      setSearch={setSearch}
      options={options}
      isLoading={isLoading}
      resolveOptionName={resolveOptionName}
      onToggleSelect={handleToggleSelect}
      onRemoveItem={handleRemoveItem}
      onSelectAll={handleSelectAll}
      onClose={() => setIsOpen(false)}
    />
  );

  if (layout === "stacked") {
    return (
      <div
        className="flex flex-col gap-1.5 min-w-[200px]"
        ref={containerRef}
        data-testid={`filter-${filterSlug}`}
      >
        <label className="text-xs font-medium text-slate-700">{label}</label>
        <div
          className={`relative border rounded-md px-3 py-1.5 transition-colors ${
            isDisabled
              ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
              : "bg-white border-slate-300 hover:border-slate-400"
          }`}
        >
          {triggerContent}
          {popover}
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
      data-testid={`filter-${filterSlug}`}
    >
      <div className="w-28 sm:w-36 px-3 sm:px-4 py-2 text-gray-700 font-medium text-xs sm:text-sm bg-gray-100/70 border-r border-gray-200 flex items-center shrink-0 select-none">
        {label}
      </div>
      <div className="flex-1 relative flex items-center px-3 py-1.5 min-w-0">
        {triggerContent}
        {popover}
      </div>
    </div>
  );
}
