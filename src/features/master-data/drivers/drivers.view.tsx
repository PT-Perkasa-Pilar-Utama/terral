"use client";

import type { JSX } from "react";
import { useDriversPresenter } from "./drivers.presenter";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";
import Pagination from "@/components/data-table/pagination";
import MasterDataFilterBar from "@/features/master-data/components/master-data-filter-bar";
import DriverTable from "./drivers-impl/driver-table";
import DriverModal from "./drivers-impl/driver-modal";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";
import { Download } from "lucide-react";
import Button from "@/components/button";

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
    handleCreate,
    handleUpdate,
    handleDelete,
    handleDownloadTemplate,
    handleImport,
    handleExport,
  } = useDriversPresenter();

  return (
    <PageContainer>
      <PageHeader parentTitle="MASTER DATA" title="DATA SOPIR" hideBackButton />

      <PageContent>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 px-4 sm:px-6 mb-6">
          <p className="text-sm text-gray-500">
            Halaman ini memungkinkan Anda untuk memantau perubahan data sopir secara menyeluruh.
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
          itemName="Sopir"
          exportLabel="Export Data Sopir"
          importLabel="Import Data Sopir"
        />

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
        <DriverModal
          mode={modalMode}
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
      )}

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
    </PageContainer>
  );
}
