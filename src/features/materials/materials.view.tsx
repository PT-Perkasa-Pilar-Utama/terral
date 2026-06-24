"use client";

import type { JSX } from "react";
import { useMaterialsPresenter } from "./materials.presenter";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";
import Pagination from "@/components/work-order-list/pagination";
import MaterialsFilterBar from "./materials-impl/materials-filter-bar";
import MaterialsTable from "./materials-impl/materials-table";
import MaterialsModal from "./materials-impl/materials-modal";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";
import { Download } from "lucide-react";
import Button from "@/components/button";

export default function MaterialsView(): JSX.Element {
  const p = useMaterialsPresenter();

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
            onClick={p.handleDownloadTemplate}
            disabled={p.isSubmitting}
            className="w-full sm:w-auto whitespace-nowrap shrink-0"
          >
            <Download size={16} /> Download Template
          </Button>
        </div>

        <MaterialsFilterBar
          searchQuery={p.searchQuery}
          setSearchQuery={p.setSearchQuery}
          onImport={p.handleImport}
          onExport={p.handleExport}
          onCreateClick={() => p.setModalMode("create")}
          isSubmitting={p.isSubmitting}
        />

        <MaterialsTable
          data={p.data}
          isLoading={p.isLoading}
          onEditAction={(item) => {
            p.setEditingMaterial(item);
            p.setModalMode("edit");
          }}
          onDeleteAction={(item) => {
            p.setDeletingMaterial(item);
          }}
          sortBy={p.sortBy}
          sortOrder={p.sortOrder}
          onSortAction={p.handleSort}
        />

        {p.totalCount > 0 && (
          <Pagination
            page={p.page}
            limit={p.limit}
            totalCount={p.totalCount}
            onPageChange={p.setPage}
            onLimitChange={p.setLimit}
          />
        )}
      </PageContent>

      {p.modalMode && (
        <MaterialsModal
          mode={p.modalMode}
          material={p.editingMaterial}
          categories={p.categories}
          isSubmitting={p.isSubmitting}
          onClose={() => {
            p.setModalMode(null);
            p.setEditingMaterial(null);
          }}
          onSubmit={(payload) =>
            payload.mode === "create" ? p.handleCreate(payload.data) : p.handleUpdate(payload.data)
          }
        />
      )}

      {p.deletingMaterial && (
        <DeleteConfirmModal
          isOpen={!!p.deletingMaterial}
          title="Hapus Barang/Jasa"
          description={
            <>
              Apa Anda yakin ingin menghapus data <strong>{p.deletingMaterial.name}</strong> ini?
            </>
          }
          confirmLabel="Iya, Hapus"
          isSubmitting={p.isSubmitting}
          onClose={() => p.setDeletingMaterial(null)}
          onConfirm={p.handleDelete}
        />
      )}
    </PageContainer>
  );
}
