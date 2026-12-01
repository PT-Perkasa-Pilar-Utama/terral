import type { JSX, ReactNode } from "react";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";
import Pagination from "@/components/data-table/pagination";
import MasterDataFilterBar from "./master-data-filter-bar";

export type MasterDataPageTemplateProps = {
  title: string;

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
  searchScope?: ReactNode;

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
  searchScope,
  totalCount,
  page,
  limit,
  setPage,
  setLimit,
  children,
}: MasterDataPageTemplateProps): JSX.Element {
  return (
    <PageContainer fill>
      <PageHeader parentTitle="MASTER DATA" title={title} hideBackButton />

      <PageContent fill>
        <MasterDataFilterBar
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onImport={onImport}
          onExport={onExport}
          onDownloadTemplate={onDownloadTemplate}
          onCreateClick={onCreateClick}
          isSubmitting={isSubmitting}
          isImporting={isImporting}
          isExporting={isExporting}
          isDownloadingTemplate={isDownloadingTemplate}
          itemName={itemName}
          importLabel={importLabel}
          exportLabel={exportLabel}
          searchPlaceholder={searchPlaceholder}
          customFilter={customFilter}
          searchScope={searchScope}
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
