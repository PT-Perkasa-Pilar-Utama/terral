"use client";

import type { JSX, ReactNode } from "react";
import { Search, FilePlus } from "lucide-react";
import { Input } from "@/components/input";
import { LinkButton } from "@/components/button";
import { AutocompleteField } from "@/components/forms/autocomplete-field";
import { DateRangePopover } from "./date-range-popover";
import type { DateRangeField } from "./date-range-rows";

export type FilterBarProps = {
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  /** Single Tanggal SPK range (Ongoing tab). Ignored when `dateRanges` is set. */
  dateFrom?: string;
  setDateFrom?: (val: string) => void;
  dateTo?: string;
  setDateTo?: (val: string) => void;
  /**
   * Ready and Done tabs. One row per date range, each switched on by its own checkbox.
   * Replaces the single range above.
   */
  dateRanges?: DateRangeField[];
  /**
   * @default false
   */
  showCreateButton?: boolean;
  /**
   * @default "Cari data SPK..."
   */
  placeholder?: string;
  /**
   * Done tab only. Renders the "Filter By: Pelanggan" autocomplete.
   * @default false
   */
  showCustomerFilter?: boolean;
  selectedCustomerId?: string | null;
  onSelectedCustomerChange?: (id: string | null) => void;
  /**
   * Ongoing and Ready tabs only. Renders the column-scope picker inside the search box (right side).
   */
  searchScope?: ReactNode;
};

export default function FilterBar({
  searchQuery,
  setSearchQuery,
  dateFrom,
  setDateFrom,
  dateTo,
  setDateTo,
  dateRanges,
  showCreateButton = false,
  placeholder = "Cari data SPK...",
  showCustomerFilter = false,
  selectedCustomerId = null,
  onSelectedCustomerChange,
  searchScope,
}: FilterBarProps): JSX.Element {
  return (
    <div className="px-4 sm:px-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 flex-wrap flex-1">
        <div data-search-box className="relative w-full sm:max-w-80">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-600 z-10"
          />
          <Input
            placeholder={placeholder}
            className={searchScope ? "pl-9 pr-10 w-full" : "pl-9 w-full"}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchScope && (
            <div className="absolute inset-y-0 right-2 flex items-center">{searchScope}</div>
          )}
        </div>

        {showCustomerFilter && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
            <span className="font-medium text-sm text-gray-600 mr-1 whitespace-nowrap">
              Pelanggan:
            </span>
            <div className="w-full sm:w-64">
              <AutocompleteField
                key="customer"
                resource="customers"
                displayKey="name"
                hideCode
                placeholder="Pilih Pelanggan..."
                value={selectedCustomerId}
                onChange={(id) => onSelectedCustomerChange?.(id)}
              />
            </div>
          </div>
        )}

        {dateRanges ? (
          <DateRangePopover ranges={dateRanges} />
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 bg-gray-50 w-full lg:w-auto">
            <span className="font-medium text-sm text-gray-600 mr-1">Tanggal SPK:</span>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="flex-1 sm:w-36">
                <Input
                  type="date"
                  value={dateFrom ?? ""}
                  onChange={(e) => setDateFrom?.(e.target.value)}
                  className="text-sm w-full"
                />
              </div>
              <span className="text-gray-400 shrink-0">-</span>
              <div className="flex-1 sm:w-36">
                <Input
                  type="date"
                  value={dateTo ?? ""}
                  onChange={(e) => setDateTo?.(e.target.value)}
                  className="text-sm w-full"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {showCreateButton && (
        <LinkButton href="/work-orders/create" variant="outline" className="w-full xl:w-auto py-2">
          <FilePlus size={16} /> Buat SPK
        </LinkButton>
      )}
    </div>
  );
}
