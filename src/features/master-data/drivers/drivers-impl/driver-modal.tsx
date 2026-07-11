"use client";

import type { JSX } from "react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "@/lib/zod";
import { driverCreateSchema } from "@/modules/master-data/master-data.schema";
import { Input } from "@/components/input";
import { SideModal } from "@/components/side-modal";

import type { Driver } from "@/modules/master-data/master-data.schema";

const formSchema = driverCreateSchema;
export type FormData = z.infer<typeof formSchema>;

export type DriverModalProps = {
  isOpen: boolean;
  mode: "create" | "edit";
  driver: Driver | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (data: FormData) => Promise<{ error?: { code: string; message: string } } | true>;
};

export default function DriverModal({
  isOpen,
  mode,
  driver,
  isSubmitting,
  onClose,
  onSubmit,
}: DriverModalProps): JSX.Element {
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
      if (mode === "edit" && driver) {
        reset({
          code: driver.code,
          name: driver.name,
        });
      } else {
        reset({
          code: "",
          name: "",
        });
      }
    }
  }, [isOpen, mode, driver, reset]);

  const onFormSubmit = async (data: FormData) => {
    const result = await onSubmit(data);

    if (result !== true && result.error) {
      if (result.error.code === "DUPLICATE_DRIVER_CODE") {
        setError("code", { type: "server", message: result.error.message });
      } else if (result.error.code === "DUPLICATE_DRIVER_NAME") {
        setError("name", { type: "server", message: result.error.message });
      }
    }
  };

  return (
    <SideModal
      isOpen={isOpen}
      onClose={onClose}
      title={mode === "create" ? "Tambah Sopir Baru" : "Edit Data Sopir"}
      subtitle="Silakan isi form di bawah dengan benar"
      isSubmitting={isSubmitting}
      formId="driver-form"
    >
      <form id="driver-form" onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Kode ID Sopir <span className="text-red-500">*</span>
          </label>
          <Input
            {...register("code")}
            placeholder="Masukkan kode ID sopir (contoh: 9001)"
            error={errors.code?.message}
            disabled={isSubmitting || mode === "edit"}
            disabledTooltip={mode === "edit" ? "Kode ID Sopir tidak dapat diubah" : undefined}
            aria-required="true"
            aria-invalid={!!errors.code}
            maxLength={20}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Nama Sopir <span className="text-red-500">*</span>
          </label>
          <Input
            {...register("name")}
            placeholder="Masukkan nama sopir"
            error={errors.name?.message}
            disabled={isSubmitting}
            aria-required="true"
            aria-invalid={!!errors.name}
            maxLength={255}
          />
        </div>
      </form>
    </SideModal>
  );
}
