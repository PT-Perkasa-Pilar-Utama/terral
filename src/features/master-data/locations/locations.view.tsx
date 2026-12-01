"use client";

import type { JSX } from "react";
import { useLocationsPresenter } from "./locations.presenter";
import MasterDataPageTemplate from "@/features/master-data/components/master-data-page";
import LocationTable from "./locations-impl/location-table";
import LocationModal from "./locations-impl/location-modal";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";
import { FloatingActionBar } from "@/components/floating-action-bar";

export default function LocationsView(): JSX.Element {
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
    editingLocation,
    setEditingLocation,
    deletingLocation,
    setDeletingLocation,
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
    sort,
  } = useLocationsPresenter();

  return (
    <>
      <MasterDataPageTemplate
        title="DATA LOKASI"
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
        itemName="Lokasi"
        exportLabel="Export Data Lokasi"
        importLabel="Import Data Lokasi"
        totalCount={totalCount}
        page={page}
        limit={limit}
        setPage={setPage}
        setLimit={setLimit}
      >
        <LocationTable
          selection={bulk}
          sort={sort}
          data={data}
          isLoading={isLoading}
          onEditAction={(location) => {
            setEditingLocation(location);
            setModalMode("edit");
          }}
          onDeleteAction={(location) => {
            setDeletingLocation(location);
          }}
        />
        <FloatingActionBar
          count={bulk.selectedIds.length}
          onAction={bulk.openConfirm}
          disabled={bulk.isBulkDeleting}
        />
      </MasterDataPageTemplate>

      <LocationModal
        mode={modalMode || "create"}
        isOpen={!!modalMode}
        location={editingLocation}
        isSubmitting={isSubmitting}
        onClose={() => {
          setModalMode(null);
          setEditingLocation(null);
        }}
        onSubmit={(formData) => {
          const payload = { ...formData, type: "bidirectional" as const };
          if (modalMode === "create") {
            return handleCreate(payload);
          } else {
            return handleUpdate(payload);
          }
        }}
      />

      {deletingLocation && (
        <DeleteConfirmModal
          isOpen={!!deletingLocation}
          title="Hapus Lokasi"
          description={<>Apa Anda yakin ingin menghapus lokasi ini?</>}
          confirmLabel="Iya, Hapus"
          isSubmitting={isSubmitting}
          onClose={() => setDeletingLocation(null)}
          onConfirm={handleDelete}
        />
      )}

      <DeleteConfirmModal
        isOpen={bulk.isConfirmOpen}
        title={`Hapus ${bulk.selectedIds.length} Lokasi`}
        description={
          <>Apa Anda yakin ingin menghapus {bulk.selectedIds.length} data lokasi yang dipilih?</>
        }
        confirmLabel="Iya, Hapus"
        isSubmitting={bulk.isBulkDeleting}
        onClose={bulk.closeConfirm}
        onConfirm={bulk.confirmBulkDelete}
      />
    </>
  );
}
