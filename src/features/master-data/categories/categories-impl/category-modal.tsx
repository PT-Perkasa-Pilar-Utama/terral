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
import { CATEGORY_TYPES } from "./types";
import type { CategoryTypeEnum } from "./types";

const formSchema = categoryCreateSchema;
export type FormData = z.infer<typeof formSchema>;

export type CategoryModalProps = {
  isOpen: boolean;
  mode: "create" | "edit";
  category: Category | null;
  defaultCategoryType?: CategoryTypeEnum | "";

  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (data: FormData) => Promise<{ error?: { code: string; message: string } } | true>;
};

export default function CategoryModal({
  isOpen,
  mode,
  category,
  defaultCategoryType,

  isSubmitting,
  onClose,
  onSubmit,
}: CategoryModalProps): JSX.Element {
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
    },
  });

  useEffect(() => {
    if (mode === "edit" && category) {
      reset({
        type: category.type,
        name: category.name,
      });
    } else {
      reset({
        ...(defaultCategoryType ? { type: defaultCategoryType } : {}),
        name: "",
      });
    }
  }, [mode, category, defaultCategoryType, reset]);

  const onFormSubmit = async (data: FormData) => {
    const result = await onSubmit(data);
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
      <form id="category-form" onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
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
        />
      </form>
    </SideModal>
  );
}
