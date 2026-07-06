"use client";

import type { JSX } from "react";
import { useLocationsPresenter } from "./locations.presenter";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";
import Pagination from "@/components/data-table/pagination";
import MasterDataFilterBar from "@/features/master-data/components/master-data-filter-bar";
import LocationTable from "./locations-impl/location-table";
import LocationModal from "./locations-impl/location-modal";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";
import { Download } from "lucide-react";
import Button from "@/components/button";

export default function LocationsView(): JSX.Element {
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
    editingLocation,
    setEditingLocation,
    deletingLocation,
    setDeletingLocation,
    isSubmitting,
    handleCreate,
    handleUpdate,
    handleDelete,
    handleDownloadTemplate,
    handleImport,
    handleExport,
  } = useLocationsPresenter();

  return (
    <PageContainer>
      <PageHeader parentTitle="MASTER DATA" title="DATA LOKASI" hideBackButton />

      <PageContent>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 px-4 sm:px-6 mb-6">
          <p className="text-sm text-gray-500">
            Halaman ini memungkinkan Anda untuk memantau perubahan data lokasi secara menyeluruh.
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
          itemName="Lokasi"
          exportLabel="Export Data Lokasi"
          importLabel="Import Data Lokasi"
        />

        <LocationTable
          data={data}
          isLoading={isLoading}
          onEditAction={(location) => {
            setEditingLocation(location);
            setModalMode("edit");
          }}
          onDeleteAction={(location) => {
            setDeletingLocation(location);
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
        <LocationModal
          mode={modalMode}
          location={editingLocation}
          isSubmitting={isSubmitting}
          onClose={() => {
            setModalMode(null);
            setEditingLocation(null);
          }}
          onSubmit={(formData) => {
            const payload = { ...formData, type: "bidirectional" as const };
            if (modalMode === "create") {
              return handleCreate(payload);
            } else {
              return handleUpdate(payload);
            }
          }}
        />
      )}

      {deletingLocation && (
        <DeleteConfirmModal
          isOpen={!!deletingLocation}
          title="Hapus Lokasi"
          description={<>Apa Anda yakin ingin menghapus lokasi ini?</>}
          confirmLabel="Iya, Hapus"
          cancelLabel="Tidak"
          isSubmitting={isSubmitting}
          onClose={() => setDeletingLocation(null)}
          onConfirm={handleDelete}
        />
      )}
    </PageContainer>
  );
}
