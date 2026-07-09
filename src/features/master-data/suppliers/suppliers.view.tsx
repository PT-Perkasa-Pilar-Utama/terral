"use client";

import type { JSX } from "react";
import { useSuppliersPresenter } from "./suppliers.presenter";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";
import Pagination from "@/components/data-table/pagination";
import MasterDataFilterBar from "@/features/master-data/components/master-data-filter-bar";
import SupplierTable from "./suppliers-impl/supplier-table";
import SupplierModal from "./suppliers-impl/supplier-modal";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";
import { Download } from "lucide-react";
import Button from "@/components/button";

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
    handleCreate,
    handleUpdate,
    handleDelete,
    handleDownloadTemplate,
    handleImport,
    handleExport,
    categories,
  } = useSuppliersPresenter();

  return (
    <PageContainer>
      <PageHeader parentTitle="MASTER DATA" title="DATA PEMASOK" hideBackButton />

      <PageContent>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 px-4 sm:px-6 mb-6">
          <p className="text-sm text-gray-500">
            Halaman ini memungkinkan Anda untuk memantau perubahan data pemasok secara menyeluruh.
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

        <MasterDataFilterBar
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onImport={handleImport}
          onExport={handleExport}
          onCreateClick={() => setModalMode("create")}
          isSubmitting={isSubmitting}
          itemName="Pemasok"
          exportLabel="Export Data Pemasok"
          importLabel="Import Data Pemasok"
        />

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
        <SupplierModal
          mode={modalMode}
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
      )}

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
    </PageContainer>
  );
}
