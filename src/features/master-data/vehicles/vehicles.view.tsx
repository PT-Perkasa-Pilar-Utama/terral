"use client";

import type { JSX } from "react";
import { useVehiclesPresenter } from "./vehicles.presenter";
import MasterDataPageTemplate from "@/features/master-data/components/master-data-page";
import VehicleTable from "./vehicles-impl/vehicle-table";
import VehicleModal from "./vehicles-impl/vehicle-modal";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";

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
  } = useVehiclesPresenter();

  return (
    <>
      <MasterDataPageTemplate
        title="DATA KENDARAAN"
        description="Halaman ini memungkinkan Anda untuk memantau perubahan data kendaraan secara menyeluruh."
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        searchPlaceholder="Cari Nopol, Kategori, atau Nama Pemasok..."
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
      >
        <VehicleTable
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
    </>
  );
}
