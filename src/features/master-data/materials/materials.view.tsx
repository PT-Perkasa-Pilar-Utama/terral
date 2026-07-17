"use client";

import type { JSX } from "react";
import { useMaterialsPresenter } from "./materials.presenter";
import MasterDataPageTemplate from "@/features/master-data/components/master-data-page";
import MaterialTable from "./materials-impl/materials-table";
import MaterialModal from "./materials-impl/materials-modal";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";

export default function MaterialsView(): JSX.Element {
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
    editingMaterial,
    setEditingMaterial,
    deletingMaterial,
    setDeletingMaterial,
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
  } = useMaterialsPresenter();

  return (
    <>
      <MasterDataPageTemplate
        title="DATA BARANG DAN JASA"
        description="Halaman ini memungkinkan Anda untuk memantau perubahan data barang dan jasa secara menyeluruh."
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
        itemName="Barang dan Jasa"
        totalCount={totalCount}
        page={page}
        limit={limit}
        setPage={setPage}
        setLimit={setLimit}
      >
        <MaterialTable
          data={data}
          isLoading={isLoading}
          onEditAction={(material) => {
            setEditingMaterial(material);
            setModalMode("edit");
          }}
          onDeleteAction={(material) => {
            setDeletingMaterial(material);
          }}
        />
      </MasterDataPageTemplate>

      <MaterialModal
        mode={modalMode || "create"}
        isOpen={!!modalMode}
        material={editingMaterial}
        categories={categories}
        isSubmitting={isSubmitting}
        onClose={() => {
          setModalMode(null);
          setEditingMaterial(null);
        }}
        onSubmit={(formData) => {
          if (modalMode === "create") {
            return handleCreate(formData);
          } else {
            return handleUpdate(formData);
          }
        }}
      />

      {deletingMaterial && (
        <DeleteConfirmModal
          isOpen={!!deletingMaterial}
          title="Hapus Barang dan Jasa"
          description={"Apa Anda yakin ingin menghapus ini?"}
          confirmLabel="Iya, Hapus"
          isSubmitting={isSubmitting}
          onClose={() => setDeletingMaterial(null)}
          onConfirm={handleDelete}
        />
      )}
    </>
  );
}
