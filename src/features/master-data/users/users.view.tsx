"use client";

import type { JSX } from "react";
import { useUsersPresenter } from "./users.presenter";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";
import Pagination from "@/components/data-table/pagination";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";
import MasterDataFilterBar from "@/features/master-data/components/master-data-filter-bar";
import UserTable from "./users-impl/users-table";
import UserModal from "./users-impl/users-modal";

export default function UsersView(): JSX.Element {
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
    editingUser,
    setEditingUser,
    deletingUser,
    setDeletingUser,
    isSubmitting,
    handleCreate,
    handleUpdate,
    handleDelete,
  } = useUsersPresenter();

  return (
    <PageContainer>
      <PageHeader parentTitle="MASTER DATA" title="MANAJEMEN USER" hideBackButton />

      <PageContent>
        <div className="pt-4 px-4 sm:px-6 mb-6">
          <p className="text-sm text-gray-500">
            Halaman ini memungkinkan Anda untuk mengelola akun pengguna aplikasi.
          </p>
        </div>

        <MasterDataFilterBar
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onCreateClick={() => setModalMode("create")}
          isSubmitting={isSubmitting}
          itemName="User"
        />

        <UserTable
          data={data}
          isLoading={isLoading}
          onEditAction={(user) => {
            setEditingUser(user);
            setModalMode("edit");
          }}
          onDeleteAction={(user) => {
            setDeletingUser(user);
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
        <UserModal
          mode={modalMode}
          user={editingUser}
          isSubmitting={isSubmitting}
          onClose={() => {
            setModalMode(null);
            setEditingUser(null);
          }}
          onCreate={handleCreate}
          onUpdate={handleUpdate}
        />
      )}

      {deletingUser && (
        <DeleteConfirmModal
          isOpen={!!deletingUser}
          title="Hapus User"
          description={
            <>
              Apa Anda yakin ingin menghapus <strong>{deletingUser.username}</strong> ini?
            </>
          }
          confirmLabel="Iya, Hapus"
          isSubmitting={isSubmitting}
          onClose={() => setDeletingUser(null)}
          onConfirm={handleDelete}
        />
      )}
    </PageContainer>
  );
}
