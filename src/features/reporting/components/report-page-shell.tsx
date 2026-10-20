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
}: ReportPageShellProps): React.JSX.Element {
  const exportButton = (
    <Button
      variant="outline"
      onClick={onExport}
      disabled={isLoading || isExporting || isEmpty}
      className="w-full sm:w-auto whitespace-nowrap"
    >
      <Download size={16} /> {isExporting ? "Mengekspor..." : "Export Report"}
    </Button>
  );

  return (
    <PageContainer>
      <PageHeader parentTitle="REPORTING" title={title} hideBackButton rightSlot={exportButton} />

      <PageContent>
        {filters}

        <Table>
          <TableHeader>{tableHead}</TableHeader>
          <TableBody>
            {isLoading && <TableLoading colSpan={100} />}
            {!isLoading && isEmpty && <TableEmpty colSpan={100} message="Data tidak ditemukan" />}
            {!isLoading && !isEmpty && tableBody}
          </TableBody>
          {!isLoading && !isEmpty && (
            <tfoot className="bg-gray-100 border-t border-gray-200 font-semibold">
              {totalsRow}
            </tfoot>
          )}
        </Table>

        {pagination}
      </PageContent>
    </PageContainer>
  );
}
