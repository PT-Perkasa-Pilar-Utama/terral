"use client";

import type { JSX } from "react";
import { useMaterialsPresenter } from "./materials.presenter";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";
import Pagination from "@/components/data-table/pagination";
import MasterDataFilterBar from "@/features/master-data/components/master-data-filter-bar";
import MaterialTable from "./materials-impl/materials-table";
import MaterialModal from "./materials-impl/materials-modal";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";
import { Download } from "lucide-react";
import Button from "@/components/button";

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
    handleCreate,
    handleUpdate,
    handleDelete,
    handleDownloadTemplate,
    handleImport,
    handleExport,
    categories,
  } = useMaterialsPresenter();

  return (
    <PageContainer>
      <PageHeader parentTitle="MASTER DATA" title="DATA BARANG DAN JASA" hideBackButton />

      <PageContent>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 px-4 sm:px-6 mb-6">
          <p className="text-sm text-gray-500">
            Halaman ini memungkinkan Anda untuk memantau perubahan data barang dan jasa secara
            menyeluruh.
          </p>
          <Button
            variant="outline"
            onClick={handleDownloadTemplate}
            disabled={isSubmitting}
            title={isSubmitting ? "Sedang memproses" : undefined}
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
          itemName="Barang/Jasa"
        />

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
        <MaterialModal
          mode={modalMode}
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
      )}

      {deletingMaterial && (
        <DeleteConfirmModal
          isOpen={!!deletingMaterial}
          title="Hapus Barang/Jasa"
          description={
            <>
              Apa Anda yakin ingin menghapus data barang/jasa{" "}
              <strong>{deletingMaterial.name}</strong> ini?
            </>
          }
          confirmLabel="Iya, Hapus"
          isSubmitting={isSubmitting}
          onClose={() => setDeletingMaterial(null)}
          onConfirm={handleDelete}
        />
      )}
    </PageContainer>
  );
}
