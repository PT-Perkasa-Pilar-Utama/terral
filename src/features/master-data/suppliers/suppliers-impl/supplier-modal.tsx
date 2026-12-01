"use client";

import type { JSX } from "react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "@/lib/zod";
import { supplierCreateSchema } from "@/modules/master-data/master-data.schema";
import { Input } from "@/components/input";
import { Select } from "@/components/dropdown";
import { SideModal } from "@/components/side-modal";

import type { Supplier } from "@/modules/master-data/master-data.schema";

const formSchema = supplierCreateSchema;
export type FormData = z.infer<typeof formSchema>;

export type SupplierModalProps = {
  isOpen: boolean;
  mode: "create" | "edit";
  supplier: Supplier | null;
  categories: { id: string; name: string }[];
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (data: FormData) => Promise<{ error?: { code: string; message: string } } | true>;
};

export default function SupplierModal({
  isOpen,
  mode,
  supplier,
  categories,
  isSubmitting,
  onClose,
  onSubmit,
}: SupplierModalProps): JSX.Element {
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
      inisial: "",
      category: "",
    },
  });

  useEffect(() => {
    if (isOpen) {
      if (mode === "edit" && supplier) {
        const categoryId = categories.find(
          (c) => c.id === supplier.category || c.name === supplier.category,
        )?.id;
        reset({
          code: supplier.code || "",
          name: supplier.name,
          inisial: supplier.inisial || "",
          category: categoryId || supplier.category || "",
        });
      } else {
        reset({
          code: "",
          name: "",
          inisial: "",
          category: "",
        });
      }
    }
  }, [isOpen, mode, supplier, categories, reset]);

  const onFormSubmit = async (data: FormData) => {
    const result = await onSubmit({ ...data, code: data.code || undefined });
    if (result && typeof result === "object" && result.error) {
      if (result.error.code === "DUPLICATE_SUPPLIER_NAME" || result.error.code === "CONFLICT") {
        setError("name", { type: "server", message: "Nama Pemasok sudah tersimpan" });
      } else if (result.error.code === "DUPLICATE_SUPPLIER_INITIAL") {
        setError("inisial", {
          type: "server",
          message: "Inisial Pemasok sudah tersimpan",
        });
      } else if (result.error.code === "DUPLICATE_SUPPLIER_CODE") {
        setError("code", { type: "server", message: "Kode Pemasok sudah digunakan" });
      } else if (
        result.error.code === "VALIDATION_ERROR" &&
        result.error.message.includes("Kode")
      ) {
        setError("code", { type: "server", message: result.error.message });
      }
    }
  };

  return (
    <SideModal
      isOpen={isOpen}
      onClose={onClose}
      title={mode === "create" ? "Tambah Pemasok Baru" : "Edit Pemasok"}
      subtitle="Silakan isi form di bawah dengan benar"
      isSubmitting={isSubmitting}
      submitLabel="Simpan"
      cancelLabel="Batal"
      formId="supplier-form"
    >
      <form id="supplier-form" onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
        <Input
          label={
            <>
              Kode ID Pemasok
              <span className="text-xs text-gray-400 font-normal whitespace-nowrap ml-1.5">
                (opsional)
              </span>
            </>
          }
          placeholder="Contoh: SUPP0001"
          {...register("code")}
          error={errors.code?.message}
          disabled={isSubmitting}
        />

        <Input
          label="Nama Pemasok"
          mandatory
          placeholder="Ketik di sini"
          {...register("name")}
          error={errors.name?.message}
          disabled={isSubmitting}
          maxLength={255}
        />

        <Select
          label="Kategori Pemasok"
          mandatory
          placeholder="Pilih Kategori"
          options={categories.map((c) => ({ label: c.name, value: c.id }))}
          {...register("category")}
          error={errors.category?.message}
          disabled={isSubmitting}
        />

        <Input
          label="Inisial Pemasok"
          mandatory
          placeholder="Ketik di sini"
          {...register("inisial")}
          error={errors.inisial?.message}
          disabled={isSubmitting}
          maxLength={50}
        />
      </form>
    </SideModal>
  );
}
