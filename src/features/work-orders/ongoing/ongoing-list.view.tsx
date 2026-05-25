"use client";

import type { JSX } from "react";
import { useOngoingListPresenter } from "./ongoing-list.presenter";
import FilterBar from "../../../components/work-order-list/filter-bar";
import ListTable from "./ongoing-list-impl/list-table";
import Pagination from "../../../components/work-order-list/pagination";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";

export default function OngoingListView(): JSX.Element {
  const {
    data,
    isLoading,
    page,
    limit,
    setPage,
    setLimit,
    searchQuery,
    setSearchQuery,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    userRole,
  } = useOngoingListPresenter();

  return (
    <PageContainer>
      <PageHeader parentTitle="WORK ORDER MANAGEMENT (SPK)" title="ONGOING" hideBackButton={true} />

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
          onPageChange={setPage}
          onLimitChange={setLimit}
          hasMore={data.length === limit}
        />
      </PageContent>
    </PageContainer>
  );
}
