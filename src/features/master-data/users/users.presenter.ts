"use client";

import { useState, useEffect, useCallback, useContext, useRef } from "react";
import { usersApi } from "./users.api";
import type { User, UserCreate, UserPatch } from "@/modules/master-data/master-data.schema";
import { ToastContext } from "@/components/toast";

export type UsersPresenterReturn = {
  data: User[];
  isLoading: boolean;
  page: number;
  limit: number;
  totalCount: number;
  setPage: (page: number) => void;
  setLimit: (limit: number) => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;

  modalMode: "create" | "edit" | null;
  setModalMode: (mode: "create" | "edit" | null) => void;
  editingUser: User | null;
  setEditingUser: (user: User | null) => void;

  deletingUser: User | null;
  setDeletingUser: (user: User | null) => void;

  isSubmitting: boolean;
  handleCreate: (data: UserCreate) => Promise<{ error?: { code: string; message: string } } | true>;
  handleUpdate: (data: UserPatch) => Promise<{ error?: { code: string; message: string } } | true>;
  handleDelete: () => Promise<boolean>;

  refetch: () => void;
};

const DUPLICATE_USERNAME_MESSAGE = "Username sudah dipakai";

export function useUsersPresenter(): UsersPresenterReturn {
  const [data, setData] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deletingUser, setDeletingUser] = useState<User | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchSeqRef = useRef(0);

  const toast = useContext(ToastContext);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchList = useCallback(async () => {
    const seq = ++fetchSeqRef.current;
    setIsLoading(true);
    const result = await usersApi.getUsers(page, limit, debouncedQuery);

    if (seq !== fetchSeqRef.current) {
      setIsLoading(false);
      return;
    }

    if (result.ok) {
      setData(result.data.items);
      setTotalCount(result.data.meta.total);
    } else {
      toast?.error("Gagal memuat daftar user");
    }
    setIsLoading(false);
  }, [page, limit, debouncedQuery, toast]);

  useEffect(() => {
    async function load() {
      try {
        await fetchList();
      } catch {
        toast?.error("Gagal memuat daftar user");
      }
    }
    void load();
  }, [fetchList, toast]);

  const handleCreate = async (
    payload: UserCreate,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    setIsSubmitting(true);
    const result = await usersApi.createUser(payload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("User baru berhasil ditambahkan");
      setModalMode(null);
      await fetchList();
      return true;
    }

    if (result.error.code === "DUPLICATE_USERNAME") {
      toast?.error(DUPLICATE_USERNAME_MESSAGE);
      return { error: { code: result.error.code, message: DUPLICATE_USERNAME_MESSAGE } };
    }

    toast?.error("Gagal menambahkan user");
    return { error: { code: "UNKNOWN", message: "Gagal menambahkan user" } };
  };

  const handleUpdate = async (
    payload: UserPatch,
  ): Promise<{ error?: { code: string; message: string } } | true> => {
    if (!editingUser)
      return { error: { code: "INTERNAL", message: "Gagal memperbarui data user" } };

    setIsSubmitting(true);
    const result = await usersApi.updateUser(editingUser.id, payload);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("Data user berhasil diubah");
      setModalMode(null);
      setEditingUser(null);
      await fetchList();
      return true;
    }

    if (result.error.code === "DUPLICATE_USERNAME") {
      toast?.error(DUPLICATE_USERNAME_MESSAGE);
      return { error: { code: result.error.code, message: DUPLICATE_USERNAME_MESSAGE } };
    }

    toast?.error("Gagal memperbarui data user");
    return { error: { code: "UNKNOWN", message: "Gagal memperbarui data user" } };
  };

  const handleDelete = async (): Promise<boolean> => {
    if (!deletingUser) return false;

    setIsSubmitting(true);
    const result = await usersApi.deleteUser(deletingUser.id);
    setIsSubmitting(false);

    if (result.ok) {
      toast?.success("User berhasil dihapus");
      setDeletingUser(null);
      await fetchList();
      return true;
    }

    toast?.error("Gagal menghapus user");
    return false;
  };

  return {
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
    refetch: fetchList,
  };
}
