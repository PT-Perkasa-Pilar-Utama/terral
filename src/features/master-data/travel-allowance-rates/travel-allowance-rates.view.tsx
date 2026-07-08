"use client";

import type { JSX } from "react";
import { useTravelAllowanceRatesPresenter } from "./travel-allowance-rates.presenter";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";
import Pagination from "@/components/data-table/pagination";
import MasterDataFilterBar from "@/features/master-data/components/master-data-filter-bar";
import TravelAllowanceRateTable from "./travel-allowance-rates-impl/travel-allowance-rate-table";
import TravelAllowanceRateModal from "./travel-allowance-rates-impl/travel-allowance-rate-modal";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";
import { Download } from "lucide-react";
import Button from "@/components/button";

export default function TravelAllowanceRatesView(): JSX.Element {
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
    modalMode,
    setModalMode,
    editingRate,
    setEditingRate,
    deletingRate,
    setDeletingRate,
    isSubmitting,
    handleCreate,
    handleUpdate,
    handleDelete,
    handleDownloadTemplate,
    handleImport,
    handleExport,
  } = useTravelAllowanceRatesPresenter();

  return (
    <PageContainer>
      <PageHeader parentTitle="MASTER DATA" title="DATA UANG JALAN" hideBackButton />

      <PageContent>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 px-4 sm:px-6 mb-6">
          <p className="text-sm text-gray-500">
            Halaman ini memungkinkan Anda untuk memantau perubahan data uang jalan secara
            menyeluruh.
          </p>
          <Button
            variant="outline"
            onClick={handleDownloadTemplate}
            disabled={isSubmitting}
            title={isSubmitting ? "Sedang memproses" : undefined}
            className="w-full sm:w-auto whitespace-nowrap shrink-0"
          >
            <Download size={16} /> Download Template
          </Button>
        </div>

        <MasterDataFilterBar
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onImport={handleImport}
          onExport={handleExport}
          onCreateClick={() => setModalMode("create")}
          isSubmitting={isSubmitting}
          itemName="Uang Jalan"
          exportLabel="Export Uang Jalan"
          importLabel="Import File Uang Jalan"
          searchPlaceholder="Cari Lokasi Asal, Tujuan, atau Kategori Kendaraan..."
        />

        <TravelAllowanceRateTable
          data={data}
          isLoading={isLoading}
          onEditAction={(rate) => {
            setEditingRate(rate);
            setModalMode("edit");
          }}
          onDeleteAction={(rate) => {
            setDeletingRate(rate);
          }}
        />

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

      {modalMode && (
        <TravelAllowanceRateModal
          mode={modalMode}
          rate={editingRate}
          isSubmitting={isSubmitting}
          onClose={() => {
            setModalMode(null);
            setEditingRate(null);
          }}
          onSubmit={(formData) => {
            const payload = {
              origin_location_id: formData.origin_location_id,
              destination_location_id: formData.destination_location_id,
              vehicle_category: formData.vehicle_category,
              amount: Number(formData.amount),
              currency: "IDR",
            };
            if (modalMode === "create") {
              return handleCreate(payload);
            } else {
              return handleUpdate(payload);
            }
          }}
        />
      )}

      {deletingRate && (
        <DeleteConfirmModal
          isOpen={!!deletingRate}
          title="Hapus Uang Jalan"
          description={<>Apa Anda yakin ingin menghapus aturan uang jalan ini?</>}
          confirmLabel="Iya, Hapus"
          cancelLabel="Batal"
          isSubmitting={isSubmitting}
          onClose={() => setDeletingRate(null)}
          onConfirm={handleDelete}
        />
      )}
    </PageContainer>
  );
}
