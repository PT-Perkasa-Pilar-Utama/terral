"use client";

import type { JSX } from "react";
import { useEffect, useRef, useState } from "react";
import { Filter, X } from "lucide-react";
import type { ColumnSearch } from "@/hooks/use-column-search";
import { toggleColumn } from "@/lib/column-search";

const FALLBACK_POPOVER_WIDTH = 352;
const VIEWPORT_MARGIN = 12;

type SearchColumnsPickerProps = {
  columnSearch: ColumnSearch;
};

/**
 * Filter icon for a search box. It opens a popover where the columns the search covers are
 * ticked in a draft, and the draft only takes effect on "Terapkan".
 */
export function SearchColumnsPicker({ columnSearch }: SearchColumnsPickerProps): JSX.Element {
  const { options, selected, apply } = columnSearch;
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>(selected);
  const [position, setPosition] = useState({
    top: 0,
    left: 0,
    width: FALLBACK_POPOVER_WIDTH,
    maxHeight: 400,
  });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const allKeys = options.map((o) => o.key);
  const isRestricted = selected.length < options.length;
  const isDraftAll = draft.length === options.length;
  const canApply = draft.length > 0;

  useEffect(() => {
    if (!isOpen) return;

    const close = (): void => setIsOpen(false);
    function handleMouseDown(event: MouseEvent): void {
      if (!(event.target instanceof Node)) return;
      if (popoverRef.current?.contains(event.target) || buttonRef.current?.contains(event.target)) {
        return;
      }
      close();
    }
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") close();
    }

    function handleScroll(event: Event): void {
      if (event.target instanceof Node && popoverRef.current?.contains(event.target)) return;
      close();
    }

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScroll, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [isOpen]);

  const handleToggleOpen = (): void => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    const button = buttonRef.current;
    if (!button) return;

    // Match the popover's width (and left edge) to the search box it belongs to.
    const searchBox = button.closest<HTMLElement>("[data-search-box]");
    const anchorRect = (searchBox ?? button).getBoundingClientRect();
    const naturalWidth = searchBox ? anchorRect.width : FALLBACK_POPOVER_WIDTH;

    // `fixed` + viewport coordinates keep the popover from being clipped by overflow parents.
    const buttonRect = button.getBoundingClientRect();
    const width = Math.min(naturalWidth, window.innerWidth - VIEWPORT_MARGIN * 2);
    const left = Math.min(
      Math.max(VIEWPORT_MARGIN, anchorRect.left),
      window.innerWidth - width - VIEWPORT_MARGIN,
    );
    // Short viewports: cap the height to the room below the button and scroll inside.
    const maxHeight = Math.max(220, window.innerHeight - buttonRect.bottom - 8 - VIEWPORT_MARGIN);
    setPosition({ top: buttonRect.bottom + 8, left, width, maxHeight });
    setDraft(selected);
    setIsOpen(true);
  };

  const handleApply = (): void => {
    if (!canApply) return;
    apply(draft);
    setIsOpen(false);
  };

  const handleReset = (): void => {
    apply(allKeys);
    setIsOpen(false);
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggleOpen}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={
          isRestricted
            ? `Kolom pencarian: ${selected.length} dari ${options.length} dipilih`
            : "Pilih kolom pencarian"
        }
        title={
          isRestricted
            ? `Pencarian dibatasi ke ${selected.length} dari ${options.length} kolom`
            : "Cari berdasarkan kolom"
        }
        className="cursor-pointer rounded p-1.5 text-blue-600 hover:bg-blue-50 transition-colors"
      >
        <Filter size={16} {...(isRestricted ? { fill: "currentColor" } : {})} />
      </button>

      {isOpen && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label="Cari berdasarkan kolom"
          className="fixed z-50 overflow-y-auto overscroll-contain rounded-lg bg-white p-4 shadow-lg ring-1 ring-gray-300"
          style={{
            top: position.top,
            left: position.left,
            width: position.width,
            maxHeight: position.maxHeight,
          }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <Filter size={16} className="text-blue-600" fill="currentColor" />
              Cari berdasarkan kolom
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Tutup"
              className="cursor-pointer rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            >
              <X size={16} />
            </button>
          </div>

          <div className="mt-3 flex items-center justify-between border-b border-gray-200 pb-2 text-sm">
            <button
              type="button"
              onClick={() => setDraft(allKeys)}
              disabled={isDraftAll}
              className="cursor-pointer font-medium text-blue-600 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Pilih semua
            </button>
            <span className="text-gray-500">
              {draft.length} dari {options.length} dipilih
            </span>
          </div>

          <div className="mt-2 flex flex-col">
            {options.map((option) => (
              <label
                key={option.key}
                className="flex cursor-pointer items-center gap-3 rounded px-1 py-2 text-sm text-slate-700 hover:bg-gray-50"
              >
                <input
                  type="checkbox"
                  checked={draft.includes(option.key)}
                  onChange={() => setDraft((prev) => toggleColumn(prev, options, option.key))}
                  className="h-4 w-4 rounded border-gray-300 accent-blue-600"
                />
                {option.label}
              </label>
            ))}
          </div>

          {!canApply && <p className="mt-1 text-xs text-red-600">Pilih minimal satu kolom</p>}

          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={handleReset}
              disabled={!isRestricted && isDraftAll}
              className="cursor-pointer flex-1 rounded-md bg-slate-100 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={handleApply}
              disabled={!canApply}
              className="cursor-pointer flex-1 rounded-md bg-blue-600 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Terapkan
            </button>
          </div>
        </div>
      )}
    </>
  );
}
