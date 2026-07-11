"use client";

import type { JSX } from "react";
import { useSuppliersPresenter } from "./suppliers.presenter";
import MasterDataPageTemplate from "@/features/master-data/components/master-data-page";
import SupplierTable from "./suppliers-impl/supplier-table";
import SupplierModal from "./suppliers-impl/supplier-modal";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";

export default function SuppliersView(): JSX.Element {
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
    editingSupplier,
    setEditingSupplier,
    deletingSupplier,
    setDeletingSupplier,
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
  } = useSuppliersPresenter();

  return (
    <>
      <MasterDataPageTemplate
        title="DATA PEMASOK"
        description="Halaman ini memungkinkan Anda untuk memantau perubahan data pemasok secara menyeluruh."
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
        itemName="Pemasok"
        exportLabel="Export Data Pemasok"
        importLabel="Import Data Pemasok"
        totalCount={totalCount}
        page={page}
        limit={limit}
        setPage={setPage}
        setLimit={setLimit}
      >
        <SupplierTable
          data={data}
          isLoading={isLoading}
          onEditAction={(supplier) => {
            setEditingSupplier(supplier);
            setModalMode("edit");
          }}
          onDeleteAction={(supplier) => {
            setDeletingSupplier(supplier);
          }}
        />
      </MasterDataPageTemplate>

      <SupplierModal
        mode={modalMode || "create"}
        isOpen={!!modalMode}
        supplier={editingSupplier}
        categories={categories}
        isSubmitting={isSubmitting}
        onClose={() => {
          setModalMode(null);
          setEditingSupplier(null);
        }}
        onSubmit={(formData) => {
          if (modalMode === "create") {
            return handleCreate(formData);
          } else {
            return handleUpdate(formData);
          }
        }}
      />

      {deletingSupplier && (
        <DeleteConfirmModal
          isOpen={!!deletingSupplier}
          title="Hapus Pemasok"
          description={<>Apa Anda yakin ingin menghapus data pemasok ini?</>}
          confirmLabel="Iya, Hapus"
          isSubmitting={isSubmitting}
          onClose={() => setDeletingSupplier(null)}
          onConfirm={handleDelete}
        />
      )}
    </>
  );
}
