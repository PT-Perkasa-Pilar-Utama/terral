import React from "react";
import { Download } from "lucide-react";
import { Table, TableHeader, TableBody, TableLoading, TableEmpty } from "@/components/table";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";
import Button from "@/components/button";

export type ReportPageShellProps = {
  title: string;
  isLoading: boolean;
  isExporting?: boolean;
  onExport: () => void;
  filters: React.ReactNode;
  tableHead: React.ReactNode;
  tableBody: React.ReactNode;
  totalsRow: React.ReactNode;
  pagination: React.ReactNode;
  isEmpty?: boolean;
  emptyMessage?: string;
  emptySubMessage?: string;
  hasActiveFilters?: boolean;
};

export function ReportPageShell({
  title,
  isLoading,
  isExporting = false,
  onExport,
  filters,
  tableHead,
  tableBody,
  totalsRow,
  pagination,
  isEmpty = false,
  emptyMessage,
  emptySubMessage,
  hasActiveFilters = false,
}: ReportPageShellProps): React.JSX.Element {
  const resolvedEmptyMessage = emptyMessage ?? "Data tidak ditemukan";
  const resolvedEmptySubMessage =
    emptySubMessage ??
    (hasActiveFilters
      ? "Tidak ada data yang sesuai dengan kriteria filter yang dipilih."
      : "Tidak ada transaksi pada rentang tanggal yang dipilih.");
  const isExportDisabled = isLoading || isExporting || isEmpty;
  let exportTooltip: string | undefined;
  if (isExporting) {
    exportTooltip = "Sedang mengekspor laporan...";
  } else if (isLoading) {
    exportTooltip = "Sedang memuat data...";
  } else if (isEmpty) {
    exportTooltip = "Tidak ada data untuk diekspor";
  }

  const exportButton = (
    <span title={exportTooltip} className="inline-block w-full sm:w-auto">
      <Button
        variant="primary"
        onClick={onExport}
        disabled={isExportDisabled}
        title={exportTooltip}
        className="w-full sm:w-auto whitespace-nowrap"
      >
        <Download size={16} /> {isExporting ? "Mengekspor..." : "Export Report"}
      </Button>
    </span>
  );

  return (
    <PageContainer fill>
      <PageHeader
        parentTitle="REKAPITULASI"
        title={title}
        hideBackButton
        rightSlot={exportButton}
      />

      <PageContent fill>
        {filters}

        <Table isSticky>
          <TableHeader isSticky>{tableHead}</TableHeader>
          <TableBody>
            {isLoading && <TableLoading colSpan={100} />}
            {!isLoading && isEmpty && (
              <TableEmpty
                colSpan={100}
                message={resolvedEmptyMessage}
                subMessage={resolvedEmptySubMessage}
              />
            )}
            {!isLoading && !isEmpty && tableBody}
          </TableBody>
          {!isLoading && !isEmpty && (
            <tfoot className="sticky bottom-0 z-10 bg-gray-100 border-t border-gray-200 font-semibold">
              {totalsRow}
            </tfoot>
          )}
        </Table>

        {pagination}
      </PageContent>
    </PageContainer>
  );
}
