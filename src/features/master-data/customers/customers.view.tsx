"use client";

import type { JSX } from "react";
import { useCustomersPresenter } from "./customers.presenter";
import MasterDataPageTemplate from "@/features/master-data/components/master-data-page";
import CustomerTable from "./customers-impl/customer-table";
import CustomerModal from "./customers-impl/customer-modal";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";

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
  } = useCustomersPresenter();

  return (
    <>
      <MasterDataPageTemplate
        title="DATA PELANGGAN"
        description="Halaman ini memungkinkan Anda untuk memantau perubahan data pelanggan secara menyeluruh."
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
    </>
  );
}
