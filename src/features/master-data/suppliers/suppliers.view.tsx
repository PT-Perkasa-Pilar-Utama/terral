"use client";

import type { JSX } from "react";
import { useSuppliersPresenter } from "./suppliers.presenter";
import MasterDataPageTemplate from "@/features/master-data/components/master-data-page";
import SupplierTable from "./suppliers-impl/supplier-table";
import SupplierModal from "./suppliers-impl/supplier-modal";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";
import { FloatingActionBar } from "@/components/floating-action-bar";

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
    bulk,
    sort,
  } = useSuppliersPresenter();

  return (
    <>
      <MasterDataPageTemplate
        title="DATA PEMASOK"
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
          selection={bulk}
          sort={sort}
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
        <FloatingActionBar
          count={bulk.selectedIds.length}
          onAction={bulk.openConfirm}
          disabled={bulk.isBulkDeleting}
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

      <DeleteConfirmModal
        isOpen={bulk.isConfirmOpen}
        title={`Hapus ${bulk.selectedIds.length} Pemasok`}
        description={
          <>Apa Anda yakin ingin menghapus {bulk.selectedIds.length} data pemasok yang dipilih?</>
        }
        confirmLabel="Iya, Hapus"
        isSubmitting={bulk.isBulkDeleting}
        onClose={bulk.closeConfirm}
        onConfirm={bulk.confirmBulkDelete}
      />
    </>
  );
}
