"use client";

import type { JSX } from "react";
import { useDoneListPresenter } from "./done-list.presenter";
import FilterBar from "@/features/work-orders/components/work-order-filter-bar";
import Pagination from "@/components/data-table/pagination";
import ListTable from "./done-list-impl/list-table";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";

export default function DoneListView(): JSX.Element {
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
    completedDate,
    selectedCustomerId,
    setSelectedCustomerId,
    userRole,
    sort,
  } = useDoneListPresenter();
  const showCreateButton = false;

  return (
    <PageContainer fill>
      <PageHeader parentTitle="WORK ORDER MANAGEMENT (SPK)" title="DONE" hideBackButton={true} />

      <PageContent fill>
        <FilterBar
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          dateRanges={[
            { label: "Tanggal SPK", filter: orderDate },
            { label: "Tanggal Selesai", filter: submittedDate },
            { label: "Tanggal Selesai Input", filter: completedDate },
          ]}
          showCreateButton={showCreateButton}
          placeholder="Cari No. SPK, DO, atau Surat Jalan..."
          showCustomerFilter={true}
          selectedCustomerId={selectedCustomerId}
          onSelectedCustomerChange={setSelectedCustomerId}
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
