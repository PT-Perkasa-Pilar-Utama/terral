"use client";

import type { JSX } from "react";
import { useCategoriesPresenter } from "./categories.presenter";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";
import Pagination from "@/components/data-table/pagination";
import MasterDataFilterBar from "@/features/master-data/components/master-data-filter-bar";
import CategoryTable from "./categories-impl/category-table";
import CategoryModal from "./categories-impl/category-modal";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";
import { Download } from "lucide-react";
import Button from "@/components/button";
import { Select } from "@/components/dropdown";
import { CATEGORY_TYPES } from "./categories-impl/types";
import type { CategoryTypeEnum } from "./categories-impl/types";

export default function CategoriesView(): JSX.Element {
  const {
    data,
    isLoading,
    activeTab,
    setActiveTab,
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
    handleCreate,
    handleUpdate,
    handleDelete,
    handleDownloadTemplate,
    handleImport,
    handleExport,
  } = useCategoriesPresenter();

  return (
    <PageContainer>
      <PageHeader parentTitle="MASTER DATA" title="MANAJEMEN KATEGORI" hideBackButton />

      <PageContent>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 px-4 sm:px-6 mb-6">
          <p className="text-sm text-gray-500">
            Halaman ini memungkinkan Anda untuk memantau perubahan data kategori secara menyeluruh.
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
          customFilter={
            <Select
              value={activeTab}
              onChange={(e) => setActiveTab(e.target.value as CategoryTypeEnum | "")}
              options={[{ label: "Semua Jenis Kategori", value: "" }, ...CATEGORY_TYPES]}
            />
          }
          onImport={handleImport}
          onExport={handleExport}
          onCreateClick={() => setModalMode("create")}
          isSubmitting={isSubmitting}
          itemName="Kategori"
          exportLabel="Export Data Kategori"
          importLabel="Import Kategori Baru"
        />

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

      <CategoryModal
        mode={modalMode || "create"}
        isOpen={!!modalMode}
        category={editingCategory}
        defaultCategoryType={activeTab === "" ? "supplier" : activeTab}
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
    </PageContainer>
  );
}
