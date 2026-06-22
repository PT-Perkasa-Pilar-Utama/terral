"use client";

import type { JSX } from "react";
import { useCustomersPresenter } from "./customers.presenter";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";
import Pagination from "@/components/work-order-list/pagination";
import CustomerFilterBar from "./customers-impl/customer-filter-bar";
import CustomerTable from "./customers-impl/customer-table";
import CustomerModal from "./customers-impl/customer-modal";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";
import { Download } from "lucide-react";
import Button from "@/components/button";
import type { CustomerCreate } from "@/modules/master-data/master-data.schema";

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
    sortBy,
    sortOrder,
    handleSort,
    modalMode,
    setModalMode,
    editingCustomer,
    setEditingCustomer,
    deletingCustomer,
    setDeletingCustomer,
    isSubmitting,
    handleCreate,
    handleUpdate,
    handleDelete,
    handleDownloadTemplate,
    handleImport,
    handleExport,
    categories,
  } = useCustomersPresenter();

  return (
    <PageContainer>
      <PageHeader parentTitle="MASTER DATA" title="DATA PELANGGAN" hideBackButton />

      <PageContent>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 px-4 sm:px-6 mb-6">
          <p className="text-sm text-gray-500">
            Halaman ini memungkinkan Anda untuk memantau perubahan data pelanggan secara menyeluruh.
          </p>
          <Button
            variant="outline"
            onClick={handleDownloadTemplate}
            disabled={isSubmitting}
            className="w-full sm:w-auto whitespace-nowrap shrink-0"
          >
            <Download size={16} /> Download Template
          </Button>
        </div>

        <CustomerFilterBar
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onImport={handleImport}
          onExport={handleExport}
          onCreateClick={() => setModalMode("create")}
          isSubmitting={isSubmitting}
        />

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
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSortAction={handleSort}
        />

        {totalCount > 0 && (
          <Pagination
            page={page}
            limit={limit}
            totalCount={totalCount}
            onPageChange={setPage}
            onLimitChange={setLimit}
          />
        )}
      </PageContent>

      {modalMode && (
        <CustomerModal
          mode={modalMode}
          customer={editingCustomer}
          categories={categories}
          isSubmitting={isSubmitting}
          onClose={() => {
            setModalMode(null);
            setEditingCustomer(null);
          }}
          onSubmit={(formData) => {
            // Need to cast back to CustomerCreate since we extended it
            const payload = formData as CustomerCreate;
            if (modalMode === "create") {
              handleCreate(payload);
            } else {
              handleUpdate(payload);
            }
          }}
        />
      )}

      {deletingCustomer && (
        <DeleteConfirmModal
          isOpen={!!deletingCustomer}
          title="Hapus Pelanggan"
          description={
            <>
              Apa Anda yakin ingin menghapus data pelanggan <strong>{deletingCustomer.name}</strong>
              ini?
            </>
          }
          isSubmitting={isSubmitting}
          onClose={() => setDeletingCustomer(null)}
          onConfirm={handleDelete}
        />
      )}
    </PageContainer>
  );
}
