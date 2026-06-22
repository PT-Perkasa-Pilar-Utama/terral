"use client";

import type { JSX } from "react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "@/lib/zod";
import { customerCreateSchema } from "@/modules/master-data/master-data.schema";
import type { Customer } from "@/modules/master-data/master-data.schema";
import { Input } from "@/components/input";
import { Select } from "@/components/dropdown";
import { SideModal } from "@/components/side-modal";

export type CustomerRow = Customer & {
  inisial?: string;
  category?: string;
};

// We use the create schema for both create and edit since the fields are the same
// Extend the BE schema since it hasn't been updated yet
const formSchema = customerCreateSchema.extend({
  name: z.string().min(1, "Nama Pelanggan wajib diisi"),
  inisial: z.string().min(1, "Inisial wajib diisi").optional(),
  category: z.string().min(1, "Kategori wajib diisi").optional(),
});
export type FormData = z.infer<typeof formSchema>;

export type CustomerModalProps = {
  mode: "create" | "edit";
  customer: CustomerRow | null;
  categories: { id: string; name: string }[];
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (data: FormData) => void;
};

export default function CustomerModal({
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
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      inisial: "",
      category: "",
    },
  });

  useEffect(() => {
    if (mode === "edit" && customer) {
      reset({
        name: customer.name,
        inisial: customer.inisial || "",
        category: customer.category || "",
      });
    } else {
      reset({
        name: "",
        inisial: "",
        category: "",
      });
    }
  }, [mode, customer, reset]);

  return (
    <SideModal
      isOpen={true}
      onClose={onClose}
      title={mode === "create" ? "TAMBAH BARU" : "UPDATE DATA"}
      subtitle="Silakan isi form di bawah dengan benar"
      isSubmitting={isSubmitting}
      submitLabel="Simpan"
      cancelLabel="Cancel"
      formId="customer-form"
    >
      <form id="customer-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
