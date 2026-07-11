"use client";

import type { JSX } from "react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "@/lib/zod";
import { locationCreateSchema } from "@/modules/master-data/master-data.schema";
import type { Location } from "@/modules/master-data/master-data.schema";
import { Input } from "@/components/input";
import { SideModal } from "@/components/side-modal";

const formSchema = z.object({
  code: locationCreateSchema.shape.code,
  name: locationCreateSchema.shape.name,
});
export type FormData = z.infer<typeof formSchema>;

export type LocationModalProps = {
  isOpen: boolean;
  mode: "create" | "edit";
  location: Location | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (data: FormData) => Promise<{ error?: { code: string; message: string } } | true>;
};

export default function LocationModal({
  isOpen,
  mode,
  location,
  isSubmitting,
  onClose,
  onSubmit,
}: LocationModalProps): JSX.Element {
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
    },
  });

  useEffect(() => {
    if (isOpen) {
      if (mode === "edit" && location) {
        reset({
          code: location.code,
          name: location.name,
        });
      } else {
        reset({
          code: "",
          name: "",
        });
      }
    }
  }, [isOpen, mode, location, reset]);

  const onFormSubmit = async (data: FormData): Promise<void> => {
    const payload = {
      code: data.code.toUpperCase(),
      name: data.name.toUpperCase(),
    };
    const result = await onSubmit(payload);
    if (result && typeof result === "object" && result.error) {
      if (result.error.code === "DUPLICATE_LOCATION_CODE" || result.error.code === "CONFLICT") {
        setError("code", { type: "server", message: "Lokasi sudah pernah ditambahkan" });
      } else if (result.error.code === "DUPLICATE_LOCATION_NAME") {
        setError("name", { type: "server", message: "Lokasi sudah pernah ditambahkan" });
      }
    }
  };

  return (
    <SideModal
      isOpen={isOpen}
      onClose={onClose}
      title={mode === "create" ? "Tambah Lokasi Baru" : "Edit Lokasi"}
      subtitle="Silakan isi form di bawah dengan benar"
      isSubmitting={isSubmitting}
      submitLabel="Simpan"
      cancelLabel="Batal"
      formId="location-form"
    >
      <form id="location-form" onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
        <Input
          label="Kode ID Lokasi"
          mandatory
          placeholder="Cth: ADMX-PL01"
          {...register("code")}
          error={errors.code?.message}
          disabled={isSubmitting || mode === "edit"}
          disabledTooltip={mode === "edit" ? "Kode ID Lokasi tidak dapat diubah" : undefined}
          maxLength={20}
        />

        <Input
          label="Lokasi Asal dan Tujuan"
          mandatory
          placeholder="Ketik di sini"
          {...register("name")}
          error={errors.name?.message}
          disabled={isSubmitting}
          maxLength={255}
        />
      </form>
    </SideModal>
  );
}
