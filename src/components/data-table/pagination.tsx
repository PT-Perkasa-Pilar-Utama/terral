import type { JSX } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Select } from "@/components/dropdown";

export type PaginationProps = {
  page: number;
  limit: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onLimitChange?: ((limit: number) => void) | undefined;
  hideLimitChanger?: boolean | undefined;
  limitOptions?: { label: string; value: string }[] | undefined;
};

export default function Pagination({
  page,
  limit,
  totalCount,
  onPageChange,
  onLimitChange,
  hideLimitChanger = false,
  limitOptions = [
    { label: "10", value: "10" },
    { label: "20", value: "20" },
    { label: "50", value: "50" },
  ],
}: PaginationProps): JSX.Element {
  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  const displayPage = Math.min(page, totalPages);
  return (
    <div className="px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 mt-4 mb-8 text-sm text-gray-600">
      {!hideLimitChanger && (
        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
          <span>Tampilkan</span>
          <div className="w-20">
            <Select
              value={String(limit)}
              onChange={(e) => {
                onLimitChange?.(Number(e.target.value));
                onPageChange(1);
              }}
              options={limitOptions}
            />
          </div>
          <span>baris</span>
        </div>
      )}

      <div
        className={`flex items-center justify-center gap-2 w-full sm:w-auto${hideLimitChanger ? " sm:ml-auto" : ""}`}
      >
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="p-1 rounded border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          aria-label="Halaman sebelumnya"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="px-2">{`Halaman ${displayPage} dari ${totalPages}`}</span>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="p-1 rounded border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          aria-label="Halaman selanjutnya"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
