"use client";

import type { JSX } from "react";
import { useCustomersPresenter } from "./customers.presenter";
import MasterDataPageTemplate from "@/features/master-data/components/master-data-page";
import CustomerTable from "./customers-impl/customer-table";
import CustomerModal from "./customers-impl/customer-modal";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";
import { FloatingActionBar } from "@/components/floating-action-bar";

export default function CustomersView(): JSX.Element {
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
    editingCustomer,
    setEditingCustomer,
    deletingCustomer,
    setDeletingCustomer,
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
  } = useCustomersPresenter();

  return (
    <>
      <MasterDataPageTemplate
        title="DATA PELANGGAN"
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
        itemName="Pelanggan"
        exportLabel="Export Data Pelanggan"
        importLabel="Import Data Pelanggan"
        totalCount={totalCount}
        page={page}
        limit={limit}
        setPage={setPage}
        setLimit={setLimit}
      >
        <CustomerTable
          selection={bulk}
          sort={sort}
          data={data}
          isLoading={isLoading}
          onEditAction={(customer) => {
            setEditingCustomer(customer);
            setModalMode("edit");
          }}
          onDeleteAction={(customer) => {
            setDeletingCustomer(customer);
          }}
        />
        <FloatingActionBar
          count={bulk.selectedIds.length}
          onAction={bulk.openConfirm}
          disabled={bulk.isBulkDeleting}
        />
      </MasterDataPageTemplate>

      <CustomerModal
        mode={modalMode || "create"}
        isOpen={!!modalMode}
        customer={editingCustomer}
        categories={categories}
        isSubmitting={isSubmitting}
        onClose={() => {
          setModalMode(null);
          setEditingCustomer(null);
        }}
        onSubmit={(formData) => {
          if (modalMode === "create") {
            return handleCreate(formData);
          } else {
            return handleUpdate(formData);
          }
        }}
      />

      {deletingCustomer && (
        <DeleteConfirmModal
          isOpen={!!deletingCustomer}
          title="Hapus Pelanggan"
          description={<>Apa Anda yakin ingin menghapus data pelanggan ini?</>}
          confirmLabel="Iya, Hapus"
          isSubmitting={isSubmitting}
          onClose={() => setDeletingCustomer(null)}
          onConfirm={handleDelete}
        />
      )}

      <DeleteConfirmModal
        isOpen={bulk.isConfirmOpen}
        title={`Hapus ${bulk.selectedIds.length} Pelanggan`}
        description={
          <>Apa Anda yakin ingin menghapus {bulk.selectedIds.length} data pelanggan yang dipilih?</>
        }
        confirmLabel="Iya, Hapus"
        isSubmitting={bulk.isBulkDeleting}
        onClose={bulk.closeConfirm}
        onConfirm={bulk.confirmBulkDelete}
      />
    </>
  );
}
