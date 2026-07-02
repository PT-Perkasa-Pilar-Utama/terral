"use client";

import type { JSX } from "react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "@/lib/zod";
import { materialCreateSchema } from "@/modules/master-data/master-data.schema";
import type { Material } from "@/modules/master-data/master-data.schema";
import { Input } from "@/components/input";
import { Select } from "@/components/dropdown";
import { SideModal } from "@/components/side-modal";

const formSchema = materialCreateSchema;
export type FormData = z.infer<typeof formSchema>;
const CATEGORY_DEFAULT_UNIT: Record<string, FormData["default_unit"]> = {
  "Jasa Angkut (Trucking Only)": "RIT",
};

function resolveDefaultUnitForCategory(category: string): FormData["default_unit"] {
  return CATEGORY_DEFAULT_UNIT[category] ?? "ton";
}

export type MaterialModalProps = {
  mode: "create" | "edit";
  material: Material | null;
  categories: { id: string; name: string }[];
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (data: FormData) => Promise<{ error?: { code: string; message: string } } | true>;
};

export default function MaterialModal({
  mode,
  material,
  categories,
  isSubmitting,
  onClose,
  onSubmit,
}: MaterialModalProps): JSX.Element {
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      code: "",
      name: "",
      category: "",
      default_unit: "ton",
    },
  });

  useEffect(() => {
    if (mode === "edit" && material) {
      reset({
        code: material.code,
        name: material.name,
        category: material.category,
        default_unit: material.default_unit,
      });
    } else {
      reset({
        code: "",
        name: "",
        category: "",
        default_unit: "ton",
      });
    }
  }, [mode, material, reset]);

  const onFormSubmit = async (data: FormData): Promise<void> => {
    const payload: FormData =
      mode === "create"
        ? { ...data, default_unit: resolveDefaultUnitForCategory(data.category) }
        : data;
    const result = await onSubmit(payload);
    if (result && typeof result === "object" && result.error) {
      if (result.error.code === "DUPLICATE_MATERIAL_CODE" || result.error.code === "CONFLICT") {
        setError("code", {
          type: "server",
          message: result.error.message || "Kode ID Barang sudah tersimpan",
        });
      } else if (result.error.code === "DUPLICATE_MATERIAL_NAME") {
        setError("name", {
          type: "server",
          message: result.error.message || "Nama Barang dan Jasa sudah tersimpan",
        });
      }
    }
  };

  return (
    <SideModal
      isOpen={true}
      onClose={onClose}
      title={mode === "create" ? "Tambah Material Baru" : "Edit Barang Jasa"}
      subtitle="Silakan isi form di bawah dengan benar"
      isSubmitting={isSubmitting}
      submitLabel="Simpan"
      cancelLabel="Batal"
      formId="material-form"
    >
      <form id="material-form" onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
        <Input
          label="Kode ID Barang"
          mandatory
          placeholder="Cth: BMI-001"
          {...register("code")}
          error={errors.code?.message}
          disabled={isSubmitting || mode === "edit"}
          className="uppercase"
        />

        <Input
          label="Nama Barang dan Jasa"
          mandatory
          placeholder="Ketik di sini"
          {...register("name")}
          error={errors.name?.message}
          disabled={isSubmitting}
        />

        <Select
          label="Kategori Barang Jasa"
          mandatory
          placeholder="Pilih Kategori"
          options={categories.map((c) => ({ label: c.name, value: c.name }))}
          {...register("category")}
          error={errors.category?.message}
          disabled={isSubmitting}
        />
      </form>
    </SideModal>
  );
}
