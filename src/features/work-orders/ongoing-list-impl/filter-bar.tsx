import type { JSX } from "react";
import { Search, FilePlus } from "lucide-react";
import { Select } from "@/components/dropdown";
import { Input } from "@/components/input";
import { LinkButton } from "@/components/button";

export type FilterBarProps = {
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  dateFrom: string;
  setDateFrom: (val: string) => void;
  dateTo: string;
  setDateTo: (val: string) => void;
};

export default function FilterBar({
  searchQuery,
  setSearchQuery,
  dateFrom,
  setDateFrom,
  dateTo,
  setDateTo,
}: FilterBarProps): JSX.Element {
  return (
    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-4">
      {" "}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 flex-wrap flex-1">
        <div className="relative w-full sm:w-64">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 z-10"
          />
          <Input
            placeholder="Cari No. SPK, DO, Surat Jalan..."
            className="pl-9 w-full"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* TBD: Need to confirm this feature */}
        <div className="w-full sm:w-32">
          <Select
            options={[{ label: "No. SPK", value: "no_spk" }]}
            defaultValue="no_spk"
            aria-label="Coming soon..."
            disabled
          />
        </div>

        {/* TBD: Need to confirm this feature */}
        <div className="w-full sm:w-40">
          <Input
            placeholder="Ketik No. SPK..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Coming soon..."
            disabled
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 bg-gray-50 w-full lg:w-auto">
          <span className="font-medium text-sm text-gray-600 mr-1">Tanggal Order:</span>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="flex-1 sm:w-36">
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="text-sm w-full"
              />
            </div>
            <span className="text-gray-400 shrink-0">-</span>
            <div className="flex-1 sm:w-36">
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="text-sm w-full"
              />
            </div>
          </div>
        </div>
      </div>
      <LinkButton href="/work-orders/create" variant="outline" className="w-full xl:w-auto py-2">
        <FilePlus size={16} /> Create SPK
      </LinkButton>
    </div>
  );
}
