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
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    selectedCustomerId,
    setSelectedCustomerId,
    userRole,
  } = useDoneListPresenter();
  const showCreateButton = false;

  return (
    <PageContainer>
      <PageHeader parentTitle="WORK ORDER MANAGEMENT (SPK)" title="DONE" hideBackButton={true} />

      <PageContent description="Deskripsi mendalam tentang sistem manajemen work order, yang menyoroti proyek-proyek saat ini, status masing-masing proyek, tenggat waktu, serta anggota tim utama yang terlibat.">
        <FilterBar
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          dateFrom={dateFrom}
          setDateFrom={setDateFrom}
          dateTo={dateTo}
          setDateTo={setDateTo}
          showCreateButton={showCreateButton}
          placeholder="Cari No. SPK, DO, atau Surat Jalan..."
          showCustomerFilter={true}
          selectedCustomerId={selectedCustomerId}
          onSelectedCustomerChange={setSelectedCustomerId}
        />
        <ListTable data={data} isLoading={isLoading} userRole={userRole} />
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
