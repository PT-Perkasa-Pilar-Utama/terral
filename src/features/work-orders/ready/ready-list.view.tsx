"use client";

import type { JSX } from "react";
import { useReadyListPresenter } from "./ready-list.presenter";
import FilterBar from "@/components/work-order-list/filter-bar";
import Pagination from "@/components/work-order-list/pagination";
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
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    userRole,
  } = useReadyListPresenter();

  return (
    <PageContainer>
      <PageHeader
        parentTitle="WORK ORDER MANAGEMENT (SPK)"
        title="READY TO PROCESS"
        hideBackButton={true}
      />

      <PageContent description="Deskripsi mendalam tentang sistem manajemen work order, yang menyoroti proyek-proyek saat ini, status masing-masing proyek, tenggat waktu, serta anggota tim utama yang terlibat.">
        <FilterBar
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          dateFrom={dateFrom}
          setDateFrom={setDateFrom}
          dateTo={dateTo}
          setDateTo={setDateTo}
          hideCreateButton={userRole !== "fieldman_1"}
        />
        <ListTable data={data} isLoading={isLoading} userRole={userRole} />
        <Pagination
          page={page}
          limit={limit}
          totalCount={totalCount}
          onPageChange={setPage}
          onLimitChange={setLimit}
          hasMore={data.length === limit}
        />
      </PageContent>
    </PageContainer>
  );
}
