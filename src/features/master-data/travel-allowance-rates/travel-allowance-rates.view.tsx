"use client";

import type { JSX } from "react";
import { useTravelAllowanceRatesPresenter } from "./travel-allowance-rates.presenter";
import MasterDataPageTemplate from "@/features/master-data/components/master-data-page";
import TravelAllowanceRateTable from "./travel-allowance-rates-impl/travel-allowance-rate-table";
import TravelAllowanceRateModal from "./travel-allowance-rates-impl/travel-allowance-rate-modal";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";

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
  } = useTravelAllowanceRatesPresenter();

  return (
    <>
      <MasterDataPageTemplate
        title="DATA UANG JALAN"
        description="Halaman ini memungkinkan Anda untuk memantau perubahan data uang jalan secara menyeluruh."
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
        searchPlaceholder="Cari Lokasi Asal, Tujuan, atau Kategori Kendaraan..."
        totalCount={totalCount}
        page={page}
        limit={limit}
        setPage={setPage}
        setLimit={setLimit}
      >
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
    </>
  );
}
