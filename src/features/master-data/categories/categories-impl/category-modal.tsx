"use client";

import type { JSX } from "react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "@/lib/zod";
import { categoryCreateSchema } from "@/modules/master-data/master-data.schema";
import { Input } from "@/components/input";
import { Select } from "@/components/dropdown";
import { SideModal } from "@/components/side-modal";

import type { Category } from "@/modules/master-data/master-data.schema";
import { CATEGORY_TYPES } from "@terral/shared";
import type { CategoryType } from "@terral/shared";
const formSchema = categoryCreateSchema;
export type FormData = z.infer<typeof formSchema>;

export type CategoryModalProps = {
  isOpen: boolean;
  mode: "create" | "edit";
  category: Category | null;

  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (data: FormData) => Promise<{ error?: { code: string; message: string } } | true>;
};

export default function CategoryModal({
  isOpen,
  mode,
  category,

  isSubmitting,
  onClose,
  onSubmit,
}: CategoryModalProps): JSX.Element {
  type CategoryFormValues = Omit<FormData, "type"> & { type: CategoryType | "" };

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    // @ts-expect-error - zodResolver infers FormData (which requires a valid enum) but we use CategoryFormValues (which allows "") to represent the initial empty state
    resolver: zodResolver(formSchema),
    defaultValues: {
      type: "",
      name: "",
    },
  });

  useEffect(() => {
    if (isOpen) {
      if (mode === "edit" && category) {
        reset({
          type: category.type,
          name: category.name,
        });
      } else {
        reset({
          type: "",
          name: "",
        });
      }
    }
  }, [isOpen, mode, category, reset]);

  const onFormSubmit = async (data: CategoryFormValues) => {
    if (data.type === "") return; // Should never happen due to zod validation
    const result = await onSubmit({ ...data, type: data.type });
    if (result && typeof result === "object" && result.error) {
      if (result.error.code === "DUPLICATE_CATEGORY_NAME" || result.error.code === "CONFLICT") {
        setError("name", { type: "server", message: "Kategori sudah tersedia" });
      }
    }
  };

  return (
    <SideModal
      isOpen={isOpen}
      onClose={onClose}
      title={mode === "create" ? "Tambah Kategori Baru" : "Edit Kategori"}
      subtitle="Silakan isi form di bawah dengan benar"
      isSubmitting={isSubmitting}
      submitLabel="Simpan"
      cancelLabel="Batal"
      formId="category-form"
    >
      <form
        id="category-form"
        // @ts-expect-error - TFieldValues infers as FieldValues due to the resolver mismatch
        onSubmit={handleSubmit(onFormSubmit)}
        className="space-y-4"
      >
        <Select
          label="Pilih Jenis Kategori"
          mandatory
          placeholder="Pilih Jenis Kategori"
          options={CATEGORY_TYPES}
          defaultValue=""
          {...register("type")}
          error={errors.type?.message}
          disabled={isSubmitting}
        />

        <Input
          label="Nama Kategori"
          mandatory
          placeholder="Ketik di sini"
          {...register("name")}
          error={errors.name?.message}
          disabled={isSubmitting}
          maxLength={50}
        />
      </form>
    </SideModal>
  );
}
