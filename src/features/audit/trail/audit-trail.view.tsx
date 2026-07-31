import type { JSX } from "react";
import { Download } from "lucide-react";
import type { AuditTrailViewProps } from "./audit-trail.model";
import Button from "@/components/button";
import Pagination from "@/components/data-table/pagination";
import { AutocompleteField } from "@/components/forms/autocomplete-field";
import { Input } from "@/components/input";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableCell,
  TableSortHead,
  TableLoading,
  TableEmpty,
} from "@/components/table";

const formatTimestamp = (iso: string): string => {
  const date = new Date(iso);
  if (isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export function AuditTrailView({
  logs,
  isLoading,
  isExporting,
  error,
  exportError,
  filters,
  meta,
  sort,
  onFilterChange,
  onExportExcel,
  onSort,
  onPageChange,
  onLimitChange,
  searchRecordOptions,
}: AuditTrailViewProps): JSX.Element {
  const renderTableBody = (): JSX.Element | JSX.Element[] => {
    if (isLoading) {
      return <TableLoading colSpan={6} />;
    }

    if (error !== null) {
      return <TableEmpty colSpan={6} message={error} />;
    }

    if (logs.length === 0) {
      return <TableEmpty colSpan={6} message="Data audit tidak ditemukan" />;
    }

    return logs.map((log) => (
      <TableRow key={`${log.id}-${log.field_changed ?? "all"}`}>
        <TableCell className="font-mono text-xs">{log.record_label}</TableCell>
        <TableCell>{log.user?.name ?? "—"}</TableCell>
        <TableCell>{log.field_label}</TableCell>
        <TableCell>{log.old_value}</TableCell>
        <TableCell>{log.new_value}</TableCell>
        <TableCell className="whitespace-nowrap">{formatTimestamp(log.created_at)}</TableCell>
      </TableRow>
    ));
  };

  return (
    <PageContainer>
      <PageHeader parentTitle="AUDIT TRAIL" title="RIWAYAT PERUBAHAN DATA" hideBackButton={true} />

      <PageContent description="Lacak riwayat perubahan data di seluruh sistem. Lihat siapa yang mengubah record, kapan perubahan terjadi, dan informasi apa saja yang diperbarui.">
        {/* Filter Bar */}
        <div className="px-4 sm:px-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 flex-wrap flex-1">
            {/* Record ID Autocomplete */}
            <div className="relative w-full sm:w-72">
              <AutocompleteField
                placeholder="Record ID"
                value={filters.record_id}
                onChange={(id: string | null) => onFilterChange("record_id", id ?? "")}
                fetcher={searchRecordOptions}
              />
            </div>

            {/* Date Range */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 bg-gray-50 w-full lg:w-auto">
              <span className="font-medium text-sm text-gray-600 mr-1">Rentang Tanggal:</span>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="flex-1 sm:w-36">
                  <Input
                    type="date"
                    value={filters.date_from}
                    onChange={(e) => onFilterChange("date_from", e.target.value)}
                    className="text-sm w-full"
                    aria-label="Tanggal dari"
                  />
                </div>
                <span className="text-gray-400 shrink-0">-</span>
                <div className="flex-1 sm:w-36">
                  <Input
                    type="date"
                    value={filters.date_to}
                    onChange={(e) => onFilterChange("date_to", e.target.value)}
                    className="text-sm w-full"
                    aria-label="Tanggal sampai"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col w-full xl:w-auto gap-1">
            <Button
              type="button"
              variant="primary"
              onClick={onExportExcel}
              disabled={isExporting}
              className="w-full xl:w-auto py-2"
            >
              <Download size={16} className="mr-2" />
              {isExporting ? "Exporting..." : "Export Excel"}
            </Button>
            {exportError !== null && (
              <p className="text-xs text-red-500 text-right">{exportError}</p>
            )}
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableSortHead
                isActive={sort.column === "record_label"}
                sortOrder={sort.direction}
                onSort={() => onSort("record_label")}
              >
                Record ID
              </TableSortHead>
              <TableSortHead
                isActive={sort.column === "user.name"}
                sortOrder={sort.direction}
                onSort={() => onSort("user.name")}
              >
                User
              </TableSortHead>
              <TableSortHead
                isActive={sort.column === "field_label"}
                sortOrder={sort.direction}
                onSort={() => onSort("field_label")}
              >
                Field Changed
              </TableSortHead>
              <TableSortHead
                isActive={sort.column === "old_value"}
                sortOrder={sort.direction}
                onSort={() => onSort("old_value")}
              >
                Old Value
              </TableSortHead>
              <TableSortHead
                isActive={sort.column === "new_value"}
                sortOrder={sort.direction}
                onSort={() => onSort("new_value")}
              >
                New Value
              </TableSortHead>
              <TableSortHead
                isActive={sort.column === "created_at"}
                sortOrder={sort.direction}
                onSort={() => onSort("created_at")}
              >
                Timeline
              </TableSortHead>
            </TableRow>
          </TableHeader>
          <TableBody>{renderTableBody()}</TableBody>
        </Table>

        {logs.length > 0 && (
          <div className="pb-4 pt-4 border-t border-gray-200">
            <Pagination
              page={meta.page}
              limit={meta.limit}
              totalCount={meta.total}
              onPageChange={onPageChange}
              onLimitChange={onLimitChange}
            />
          </div>
        )}
      </PageContent>
    </PageContainer>
  );
}
