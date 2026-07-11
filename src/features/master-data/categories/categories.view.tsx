"use client";

import type { JSX } from "react";
import { useCategoriesPresenter } from "./categories.presenter";
import MasterDataPageTemplate from "@/features/master-data/components/master-data-page";
import CategoryTable from "./categories-impl/category-table";
import CategoryModal from "./categories-impl/category-modal";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";

export default function CategoriesView(): JSX.Element {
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
    editingCategory,
    setEditingCategory,
    deletingCategory,
    setDeletingCategory,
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
  } = useCategoriesPresenter();

  return (
    <>
      <MasterDataPageTemplate
        title="MANAJEMEN KATEGORI"
        description="Halaman ini memungkinkan Anda untuk memantau perubahan data kategori secara menyeluruh."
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
        itemName="Kategori"
        exportLabel="Export Data Kategori"
        importLabel="Import Kategori Baru"
        totalCount={totalCount}
        page={page}
        limit={limit}
        setPage={setPage}
        setLimit={setLimit}
      >
        <CategoryTable
          data={data}
          isLoading={isLoading}
          onEditAction={(category) => {
            setEditingCategory(category);
            setModalMode("edit");
          }}
          onDeleteAction={(category) => {
            setDeletingCategory(category);
          }}
        />
      </MasterDataPageTemplate>

      <CategoryModal
        mode={modalMode || "create"}
        isOpen={!!modalMode}
        category={editingCategory}
        isSubmitting={isSubmitting}
        onClose={() => {
          setModalMode(null);
          setEditingCategory(null);
        }}
        onSubmit={(formData) => {
          if (modalMode === "create") {
            return handleCreate(formData);
          } else {
            return handleUpdate(formData);
          }
        }}
      />

      {deletingCategory && (
        <DeleteConfirmModal
          isOpen={!!deletingCategory}
          title="Hapus Kategori"
          description={<>Apa Anda yakin ingin menghapus data kategori ini?</>}
          confirmLabel="Iya, Hapus"
          isSubmitting={isSubmitting}
          onClose={() => setDeletingCategory(null)}
          onConfirm={handleDelete}
        />
      )}
    </>
  );
}
