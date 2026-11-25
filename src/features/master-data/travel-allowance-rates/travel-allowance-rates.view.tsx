"use client";

import type { JSX } from "react";
import { useTravelAllowanceRatesPresenter } from "./travel-allowance-rates.presenter";
import MasterDataPageTemplate from "@/features/master-data/components/master-data-page";
import TravelAllowanceRateTable from "./travel-allowance-rates-impl/travel-allowance-rate-table";
import TravelAllowanceRateModal from "./travel-allowance-rates-impl/travel-allowance-rate-modal";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";
import { FloatingActionBar } from "@/components/floating-action-bar";
import { SearchColumnsPicker } from "@/components/data-table/search-columns-picker";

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
    isImporting,
    isExporting,
    isDownloading,
    handleCreate,
    handleUpdate,
    handleDelete,
    handleDownloadTemplate,
    handleImport,
    handleExport,
    bulk,
    columnSearch,
  } = useTravelAllowanceRatesPresenter();

  return (
    <>
      <MasterDataPageTemplate
        title="DATA UANG JALAN"
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onImport={handleImport}
        onExport={handleExport}
        onDownloadTemplate={handleDownloadTemplate}
        onCreateClick={() => setModalMode("create")}
        isSubmitting={isSubmitting}
        isImporting={isImporting}
        isExporting={isExporting}
        isDownloadingTemplate={isDownloading}
        itemName="Uang Jalan"
        exportLabel="Export Uang Jalan"
        importLabel="Import File Uang Jalan"
        totalCount={totalCount}
        page={page}
        limit={limit}
        setPage={setPage}
        setLimit={setLimit}
        searchScope={<SearchColumnsPicker columnSearch={columnSearch} />}
      >
        <TravelAllowanceRateTable
          selection={bulk}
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
        <FloatingActionBar
          count={bulk.selectedIds.length}
          onAction={bulk.openConfirm}
          disabled={bulk.isBulkDeleting}
        />
      </MasterDataPageTemplate>

      <TravelAllowanceRateModal
        mode={modalMode || "create"}
        isOpen={!!modalMode}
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

      <DeleteConfirmModal
        isOpen={bulk.isConfirmOpen}
        title={`Hapus ${bulk.selectedIds.length} Uang Jalan`}
        description={
          <>
            Apa Anda yakin ingin menghapus {bulk.selectedIds.length} data uang jalan yang dipilih?
          </>
        }
        confirmLabel="Iya, Hapus"
        isSubmitting={bulk.isBulkDeleting}
        onClose={bulk.closeConfirm}
        onConfirm={bulk.confirmBulkDelete}
      />
    </>
  );
}
