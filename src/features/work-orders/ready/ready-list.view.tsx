"use client";

import type { JSX } from "react";
import { useReadyListPresenter } from "./ready-list.presenter";
import FilterBar from "@/features/work-orders/components/work-order-filter-bar";
import Pagination from "@/components/data-table/pagination";
import { SearchColumnsPicker } from "@/components/data-table/search-columns-picker";
import ListTable from "./ready-impl/list-table";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";

export default function ReadyListView(): JSX.Element {
  const {
    data,
    isLoading,
    page,
    limit,
    totalCount,
    setPage,
    setLimit,
    searchQuery,
    setSearchQuery,
    orderDate,
    submittedDate,
    userRole,
    sort,
    columnSearch,
  } = useReadyListPresenter();

  const showCreateButton = false;

  return (
    <PageContainer fill>
      <PageHeader
        parentTitle="WORK ORDER MANAGEMENT (SPK)"
        title="READY TO PROCESS"
        hideBackButton={true}
      />

      <PageContent fill>
        <FilterBar
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          dateRanges={[
            { label: "Tanggal SPK", filter: orderDate },
            { label: "Tanggal Selesai", filter: submittedDate },
          ]}
          showCreateButton={showCreateButton}
          searchScope={<SearchColumnsPicker columnSearch={columnSearch} />}
        />
        <ListTable sort={sort} data={data} isLoading={isLoading} userRole={userRole} />
        <Pagination
          page={page}
          limit={limit}
          totalCount={totalCount}
          onPageChange={setPage}
          onLimitChange={setLimit}
        />
      </PageContent>
    </PageContainer>
  );
}
