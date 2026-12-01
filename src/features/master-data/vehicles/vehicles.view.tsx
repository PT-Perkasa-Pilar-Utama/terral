"use client";

import type { JSX } from "react";
import { useVehiclesPresenter } from "./vehicles.presenter";
import MasterDataPageTemplate from "@/features/master-data/components/master-data-page";
import VehicleTable from "./vehicles-impl/vehicle-table";
import VehicleModal from "./vehicles-impl/vehicle-modal";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";
import { FloatingActionBar } from "@/components/floating-action-bar";
import { SearchColumnsPicker } from "@/components/data-table/search-columns-picker";

export function VehiclesView(): JSX.Element {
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
    editingVehicle,
    setEditingVehicle,
    deletingVehicle,
    setDeletingVehicle,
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
    categories,
    bulk,
    sort,
    columnSearch,
  } = useVehiclesPresenter();

  return (
    <>
      <MasterDataPageTemplate
        title="DATA KENDARAAN"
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
        itemName="Kendaraan"
        exportLabel="Export Data Kendaraan"
        importLabel="Import Data Kendaraan"
        totalCount={totalCount}
        page={page}
        limit={limit}
        setPage={setPage}
        setLimit={setLimit}
        searchScope={<SearchColumnsPicker columnSearch={columnSearch} />}
      >
        <VehicleTable
          selection={bulk}
          sort={sort}
          data={data}
          isLoading={isLoading}
          onEditAction={(vehicle) => {
            setEditingVehicle(vehicle);
            setModalMode("edit");
          }}
          onDeleteAction={(vehicle) => {
            setDeletingVehicle(vehicle);
          }}
        />
        <FloatingActionBar
          count={bulk.selectedIds.length}
          onAction={bulk.openConfirm}
          disabled={bulk.isBulkDeleting}
        />
      </MasterDataPageTemplate>

      <VehicleModal
        mode={modalMode || "create"}
        isOpen={!!modalMode}
        vehicle={editingVehicle}
        categories={categories}
        isSubmitting={isSubmitting}
        onClose={() => {
          setModalMode(null);
          setEditingVehicle(null);
        }}
        onSubmit={(formData) => {
          if (modalMode === "create") {
            return handleCreate(formData);
          } else {
            return handleUpdate(formData);
          }
        }}
      />

      {deletingVehicle && (
        <DeleteConfirmModal
          isOpen={!!deletingVehicle}
          title="Hapus Kendaraan"
          description={
            <>
              Apa Anda yakin ingin menghapus kendaraan{" "}
              <strong>{deletingVehicle.plate_number}</strong>?
            </>
          }
          confirmLabel="Iya, Hapus"
          isSubmitting={isSubmitting}
          onClose={() => setDeletingVehicle(null)}
          onConfirm={handleDelete}
        />
      )}

      <DeleteConfirmModal
        isOpen={bulk.isConfirmOpen}
        title={`Hapus ${bulk.selectedIds.length} Kendaraan`}
        description={
          <>Apa Anda yakin ingin menghapus {bulk.selectedIds.length} data kendaraan yang dipilih?</>
        }
        confirmLabel="Iya, Hapus"
        isSubmitting={bulk.isBulkDeleting}
        onClose={bulk.closeConfirm}
        onConfirm={bulk.confirmBulkDelete}
      />
    </>
  );
}
