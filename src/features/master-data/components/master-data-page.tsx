import type { JSX, ReactNode } from "react";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";
import Pagination from "@/components/data-table/pagination";
import MasterDataFilterBar from "./master-data-filter-bar";
import { Download } from "lucide-react";
import Button from "@/components/button";

export type MasterDataPageTemplateProps = {
  title: string;
  description: string;

  // Filter Bar Props
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  onImport?: (file: File) => void;
  onExport?: () => void;
  onDownloadTemplate?: () => void;
  onCreateClick: () => void;
  isSubmitting?: boolean | undefined;
  isImporting?: boolean | undefined;
  isExporting?: boolean | undefined;
  isDownloadingTemplate?: boolean | undefined;
  itemName: string;
  importLabel?: string;
  exportLabel?: string;
  searchPlaceholder?: string;
  customFilter?: ReactNode;

  // Pagination Props
  totalCount: number;
  page: number;
  limit: number;
  setPage: (val: number) => void;
  setLimit: (val: number) => void;

  // Children (Table, Modals)
  children: ReactNode;
};

export default function MasterDataPageTemplate({
  title,
  description,
  searchQuery,
  setSearchQuery,
  onImport,
  onExport,
  onDownloadTemplate,
  onCreateClick,
  isSubmitting,
  isImporting,
  isExporting,
  isDownloadingTemplate,
  itemName,
  importLabel,
  exportLabel,
  searchPlaceholder,
  customFilter,
  totalCount,
  page,
  limit,
  setPage,
  setLimit,
  children,
}: MasterDataPageTemplateProps): JSX.Element {
  return (
    <PageContainer>
      <PageHeader parentTitle="MASTER DATA" title={title} hideBackButton />

      <PageContent>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 px-4 sm:px-6 mb-6">
          <p className="text-sm text-gray-500">{description}</p>
          {onDownloadTemplate && (
            <Button
              variant="outline"
              onClick={onDownloadTemplate}
              disabled={isSubmitting || isDownloadingTemplate}
              title={isSubmitting || isDownloadingTemplate ? "Sedang memproses" : undefined}
              className="w-full sm:w-auto whitespace-nowrap"
            >
              <Download size={16} />{" "}
              {isDownloadingTemplate ? "Downloading..." : "Download Template"}
            </Button>
          )}
        </div>

        <MasterDataFilterBar
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onImport={onImport}
          onExport={onExport}
          onCreateClick={onCreateClick}
          isSubmitting={isSubmitting}
          isImporting={isImporting}
          isExporting={isExporting}
          itemName={itemName}
          importLabel={importLabel}
          exportLabel={exportLabel}
          searchPlaceholder={searchPlaceholder}
          customFilter={customFilter}
        />

        {children}

        {totalCount > 0 && (
          <Pagination
            page={page}
            limit={limit}
            totalCount={totalCount}
            onPageChange={setPage}
            onLimitChange={setLimit}
          />
        )}
      </PageContent>
    </PageContainer>
  );
}
