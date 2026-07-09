"use client";

import type { JSX } from "react";
import { useVehiclesPresenter } from "./vehicles.presenter";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";
import Pagination from "@/components/data-table/pagination";
import MasterDataFilterBar from "@/features/master-data/components/master-data-filter-bar";
import VehicleTable from "./vehicles-impl/vehicle-table";
import VehicleModal from "./vehicles-impl/vehicle-modal";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";
import { Download } from "lucide-react";
import Button from "@/components/button";

export function VehiclesView(): JSX.Element {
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
    editingVehicle,
    setEditingVehicle,
    deletingVehicle,
    setDeletingVehicle,
    isSubmitting,
    handleCreate,
    handleUpdate,
    handleDelete,
    handleDownloadTemplate,
    handleImport,
    handleExport,
    categories,
  } = useVehiclesPresenter();

  return (
    <PageContainer>
      <PageHeader parentTitle="MASTER DATA" title="DATA KENDARAAN" hideBackButton />

      <PageContent>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 px-4 sm:px-6 mb-6">
          <p className="text-sm text-gray-500">
            Halaman ini memungkinkan Anda untuk memantau perubahan data kendaraan secara menyeluruh.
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
          itemName="Kendaraan"
          exportLabel="Export Data Kendaraan"
          importLabel="Import Data Kendaraan"
        />

        <VehicleTable
          data={data}
          isLoading={isLoading}
          onEditAction={(vehicle) => {
            setEditingVehicle(vehicle);
            setModalMode("edit");
          }}
          onDeleteAction={(vehicle) => {
            setDeletingVehicle(vehicle);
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
        <VehicleModal
          mode={modalMode}
          vehicle={editingVehicle}
          categories={categories}
          isSubmitting={isSubmitting}
          onClose={() => {
            setModalMode(null);
            setEditingVehicle(null);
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

      {deletingVehicle && (
        <DeleteConfirmModal
          isOpen={!!deletingVehicle}
          title="Hapus Kendaraan"
          description={
            <>Apa Anda yakin ingin menghapus kendaraan {deletingVehicle.plate_number}?</>
          }
          confirmLabel="Iya, Hapus"
          isSubmitting={isSubmitting}
          onClose={() => setDeletingVehicle(null)}
          onConfirm={handleDelete}
        />
      )}
    </PageContainer>
  );
}
