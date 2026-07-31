"use client";

import type { JSX } from "react";
import { useUsersPresenter } from "./users.presenter";
import MasterDataPageTemplate from "@/features/master-data/components/master-data-page";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";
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
    <>
      <MasterDataPageTemplate
        title="MANAJEMEN USER"
        description="Halaman ini memungkinkan Anda untuk mengelola akun pengguna aplikasi."
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onCreateClick={() => setModalMode("create")}
        isSubmitting={isSubmitting}
        itemName="User"
        totalCount={totalCount}
        page={page}
        limit={limit}
        setPage={setPage}
        setLimit={setLimit}
      >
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
      </MasterDataPageTemplate>

      <UserModal
        mode={modalMode || "create"}
        isOpen={!!modalMode}
        user={editingUser}
        isSubmitting={isSubmitting}
        onClose={() => {
          setModalMode(null);
          setEditingUser(null);
        }}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
      />

      {deletingUser && (
        <DeleteConfirmModal
          isOpen={true}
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
    </>
  );
}
