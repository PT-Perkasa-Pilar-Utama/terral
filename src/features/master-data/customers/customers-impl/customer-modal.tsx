"use client";

import type { JSX } from "react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "@/lib/zod";
import { customerCreateSchema } from "@/modules/master-data/master-data.schema";
import { Input } from "@/components/input";
import { Select } from "@/components/dropdown";
import { SideModal } from "@/components/side-modal";

import type { CustomerRow } from "./types";

const formSchema = customerCreateSchema;
export type FormData = z.infer<typeof formSchema>;

export type CustomerModalProps = {
  isOpen: boolean;
  mode: "create" | "edit";
  customer: CustomerRow | null;
  categories: { id: string; name: string }[];
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (data: FormData) => Promise<{ error?: { code: string; message: string } } | true>;
};

export default function CustomerModal({
  isOpen,
  mode,
  customer,
  categories,
  isSubmitting,
  onClose,
  onSubmit,
}: CustomerModalProps): JSX.Element {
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
      if (mode === "edit" && customer) {
        const categoryId = categories.find(
          (c) => c.id === customer.category || c.name === customer.category,
        )?.id;
        reset({
          code: customer.code || "",
          name: customer.name,
          inisial: customer.inisial || "",
          category: categoryId || customer.category || "",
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
  }, [isOpen, mode, customer, categories, reset]);

  const onFormSubmit = async (data: FormData) => {
    const result = await onSubmit({ ...data, code: data.code || undefined });
    if (result && typeof result === "object" && result.error) {
      if (result.error.code === "DUPLICATE_CUSTOMER_NAME" || result.error.code === "CONFLICT") {
        setError("name", { type: "server", message: "Pelanggan sudah pernah ditambahkan" });
      } else if (result.error.code === "DUPLICATE_CUSTOMER_INITIAL") {
        setError("inisial", {
          type: "server",
          message: "Inisial Pelanggan sudah pernah ditambahkan",
        });
      } else if (result.error.code === "DUPLICATE_CUSTOMER_CODE") {
        setError("code", { type: "server", message: "Kode Pelanggan sudah digunakan" });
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
      title={mode === "create" ? "Tambah Pelanggan Baru" : "Edit Pelanggan"}
      subtitle="Silakan isi form di bawah dengan benar"
      isSubmitting={isSubmitting}
      submitLabel="Simpan"
      cancelLabel="Batal"
      formId="customer-form"
    >
      <form id="customer-form" onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
        <Input
          label={
            <>
              Kode ID Pelanggan
              <span className="text-xs text-gray-400 font-normal whitespace-nowrap ml-1.5">
                (opsional)
              </span>
            </>
          }
          placeholder="Contoh: CUST0001"
          {...register("code")}
          error={errors.code?.message}
          disabled={isSubmitting}
        />

        <Input
          label="Nama Pelanggan"
          mandatory
          placeholder="Ketik di sini"
          {...register("name")}
          error={errors.name?.message}
          disabled={isSubmitting}
        />

        <Select
          label="Kategori Pelanggan"
          mandatory
          placeholder="Pilih Kategori"
          options={categories.map((c) => ({ label: c.name, value: c.id }))}
          {...register("category")}
          error={errors.category?.message}
          disabled={isSubmitting}
        />

        <Input
          label="Inisial Pelanggan"
          mandatory
          placeholder="Ketik di sini"
          {...register("inisial")}
          error={errors.inisial?.message}
          disabled={isSubmitting}
        />
      </form>
    </SideModal>
  );
}
