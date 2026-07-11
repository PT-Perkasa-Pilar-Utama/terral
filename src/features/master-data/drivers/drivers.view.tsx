"use client";

import type { JSX } from "react";
import { useDriversPresenter } from "./drivers.presenter";
import MasterDataPageTemplate from "@/features/master-data/components/master-data-page";
import DriverTable from "./drivers-impl/driver-table";
import DriverModal from "./drivers-impl/driver-modal";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";

export function DriversView(): JSX.Element {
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
    editingDriver,
    setEditingDriver,
    deletingDriver,
    setDeletingDriver,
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
  } = useDriversPresenter();

  return (
    <>
      <MasterDataPageTemplate
        title="DATA SOPIR"
        description="Halaman ini memungkinkan Anda untuk memantau perubahan data sopir secara menyeluruh."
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
        itemName="Sopir"
        exportLabel="Export Data Sopir"
        importLabel="Import Data Sopir"
        totalCount={totalCount}
        page={page}
        limit={limit}
        setPage={setPage}
        setLimit={setLimit}
      >
        <DriverTable
          data={data}
          isLoading={isLoading}
          onEditAction={(driver) => {
            setEditingDriver(driver);
            setModalMode("edit");
          }}
          onDeleteAction={(driver) => {
            setDeletingDriver(driver);
          }}
        />
      </MasterDataPageTemplate>

      <DriverModal
        mode={modalMode || "create"}
        isOpen={!!modalMode}
        driver={editingDriver}
        isSubmitting={isSubmitting}
        onClose={() => {
          setModalMode(null);
          setEditingDriver(null);
        }}
        onSubmit={(formData) => {
          if (modalMode === "create") {
            return handleCreate(formData);
          } else {
            return handleUpdate(formData);
          }
        }}
      />

      {deletingDriver && (
        <DeleteConfirmModal
          isOpen={!!deletingDriver}
          title="Hapus Data Sopir"
          description="Apa Anda yakin ingin menghapus data sopir ini?"
          confirmLabel="Iya, Hapus"
          isSubmitting={isSubmitting}
          onClose={() => setDeletingDriver(null)}
          onConfirm={handleDelete}
        />
      )}
    </>
  );
}
