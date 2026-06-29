"use client";

import type { JSX } from "react";
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "@/lib/zod";
import { Input } from "@/components/input";
import { Select } from "@/components/dropdown";
import { SideModal } from "@/components/side-modal";
import type { UserRow } from "./types";
import { ROLE_LABELS } from "./types";
import type { UserCreate, UserPatch } from "../users.api";

const USER_ROLES = ["fieldman_1", "fieldman_2", "super_admin"] as const;

const ROLE_OPTIONS = USER_ROLES.map((key) => ({
  value: key,
  label: ROLE_LABELS[key],
}));

// Create: password wajib diisi (min 8 karakter).
const createFormSchema = z.object({
  name: z.string().min(1, "Nama wajib diisi"),
  username: z.string().min(1, "Username wajib diisi"),
  password: z.string().min(8, "Password minimal 8 karakter"),
  role: z.enum(USER_ROLES, { error: "Role wajib dipilih" }),
});

// Edit: password opsional. Kosong artinya "tidak diubah", tapi jika diisi
// tetap harus memenuhi minimal 8 karakter.
const editFormSchema = z.object({
  name: z.string().min(1, "Nama wajib diisi"),
  username: z.string().min(1, "Username wajib diisi"),
  password: z.union([z.literal(""), z.string().min(8, "Password minimal 8 karakter")]).optional(),
  role: z.enum(USER_ROLES, { error: "Role wajib dipilih" }),
});

type CreateFormData = z.infer<typeof createFormSchema>;
type EditFormData = z.infer<typeof editFormSchema>;
type FormData = CreateFormData | EditFormData;

export type UserModalProps = {
  mode: "create" | "edit";
  user: UserRow | null;
  isSubmitting: boolean;
  onClose: () => void;
  onCreate: (data: UserCreate) => Promise<{ error?: { code: string; message: string } } | true>;
  onUpdate: (data: UserPatch) => Promise<{ error?: { code: string; message: string } } | true>;
};

export default function UserModal({
  mode,
  user,
  isSubmitting,
  onClose,
  onCreate,
  onUpdate,
}: UserModalProps): JSX.Element {
  const schema = useMemo(() => (mode === "edit" ? editFormSchema : createFormSchema), [mode]);

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    if (mode === "edit" && user) {
      reset({
        name: user.name,
        username: user.username,
        password: "",
        role: user.role,
      });
    } else {
      reset({
        name: "",
        username: "",
        password: "",
      });
    }
  }, [mode, user, reset]);

  const onFormSubmit = async (data: FormData): Promise<void> => {
    let result: { error?: { code: string; message: string } } | true;

    if (mode === "create") {
      // Saat mode create, resolver yang aktif adalah createFormSchema,
      // sehingga `password` sudah pasti berupa string non-kosong di sini.
      const payload: UserCreate = {
        name: data.name,
        username: data.username,
        password: data.password ?? "",
        role: data.role,
      };
      result = await onCreate(payload);
    } else {
      // Saat edit dan password dibiarkan kosong, jangan kirim field password
      // sama sekali supaya backend tidak mengubah password yang ada.
      const payload: UserPatch = {
        name: data.name,
        username: data.username,
        role: data.role,
        ...(data.password ? { password: data.password } : {}),
      };
      result = await onUpdate(payload);
    }

    if (result && typeof result === "object" && result.error) {
      if (result.error.code === "DUPLICATE_USERNAME") {
        setError("username", { type: "server", message: "Username sudah dipakai" });
      }
    }
  };

  return (
    <SideModal
      isOpen={true}
      onClose={onClose}
      title={mode === "create" ? "Tambah User" : "Edit User"}
      subtitle="Silakan isi form di bawah dengan benar"
      isSubmitting={isSubmitting}
      submitLabel="Simpan"
      cancelLabel="Batal"
      formId="user-form"
    >
      <form id="user-form" onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
        <Input
          label="Nama"
          mandatory
          placeholder="Ketik di sini"
          {...register("name")}
          error={errors.name?.message}
          disabled={isSubmitting}
        />

        <Input
          label="Username"
          mandatory
          placeholder="Ketik di sini"
          {...register("username")}
          error={errors.username?.message}
          disabled={isSubmitting}
        />

        <Input
          label="Password"
          mandatory={mode === "create"}
          type="password"
          placeholder={mode === "edit" ? "Kosongkan jika tidak ingin mengubah" : "Ketik di sini"}
          {...register("password")}
          error={errors.password?.message}
          disabled={isSubmitting}
        />

        <Select
          label="Role"
          mandatory
          placeholder="Pilih Role"
          options={ROLE_OPTIONS}
          {...register("role")}
          error={errors.role?.message}
          disabled={isSubmitting}
        />
      </form>
    </SideModal>
  );
}
