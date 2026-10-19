import React from "react";
import { Loader2, Upload } from "lucide-react";
import { TableLoading, TableEmpty } from "@/components/table";

export type ReportPageShellProps = {
  title: string;
  description?: string;
  isLoading: boolean;
  isExporting?: boolean;
  onExport: () => void;
  filters: React.ReactNode;
  tableHead: React.ReactNode;
  tableBody: React.ReactNode;
  totalsRow: React.ReactNode;
  pagination: React.ReactNode;
  isEmpty?: boolean;
};

export function ReportPageShell({
  title,
  description,
  isLoading,
  isExporting = false,
  onExport,
  filters,
  tableHead,
  tableBody,
  totalsRow,
  pagination,
  isEmpty = false,
}: ReportPageShellProps): React.JSX.Element {
  return (
    <div className="flex flex-col gap-6 p-6 h-full max-w-[1600px] mx-auto w-full">
      {/* Header, Deskripsi & Export Button */}
      <div className="flex flex-col gap-4">
        <h1 className="text-xl font-bold uppercase text-primary">{title}</h1>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {description ? <p className="text-sm text-slate-600">{description}</p> : <span />}
          <button
            onClick={onExport}
            disabled={isLoading || isExporting || isEmpty}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-white text-slate-800 border border-slate-300 rounded-md text-sm font-medium hover:bg-slate-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isExporting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            {isExporting ? "Mengekspor..." : "Export Report"}
          </button>
        </div>
      </div>

      {/* Filter Bar Slot */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200">{filters}</div>

      {/* Table Area */}
      <div className="bg-white flex flex-col flex-1 min-h-0 rounded-lg shadow-sm border border-slate-200 overflow-hidden">
        <div className="flex-1 overflow-auto">
          <table className="w-full text-sm text-left whitespace-nowrap">
            <thead className="text-xs text-slate-600 bg-slate-50 uppercase sticky top-0 z-10 shadow-sm">
              {tableHead}
            </thead>
            <tbody className="divide-y divide-slate-200">
              {isLoading && <TableLoading colSpan={100} />}
              {!isLoading && isEmpty && <TableEmpty colSpan={100} message="Data tidak ditemukan" />}
              {!isLoading && !isEmpty && tableBody}
            </tbody>
            {!isLoading && !isEmpty && (
              <tfoot className="bg-slate-50 font-semibold text-slate-800 sticky bottom-0 z-10 shadow-[0_-1px_2px_rgba(0,0,0,0.05)]">
                {totalsRow}
              </tfoot>
            )}
          </table>
        </div>

        {/* Pagination Slot */}
        <div className="p-4 border-t border-slate-200 bg-white">{pagination}</div>
      </div>
    </div>
  );
}
