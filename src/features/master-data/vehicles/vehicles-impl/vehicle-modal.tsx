"use client";

import type { JSX } from "react";
import { useEffect } from "react";
import type { SubmitHandler } from "react-hook-form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "@/lib/zod";
import { vehicleCreateSchema } from "@/modules/master-data/master-data.schema";
import { Input } from "@/components/input";
import { Select } from "@/components/dropdown";
import { SideModal } from "@/components/side-modal";
import { AutocompleteField } from "@/components/forms/autocomplete-field";
import { vehiclesApi } from "../vehicles.api";

import type { Vehicle } from "@/modules/master-data/master-data.schema";

const formSchema = vehicleCreateSchema;
export type FormData = z.infer<typeof formSchema>;
type VehicleFormValues = Omit<FormData, "vehicle_type"> & {
  vehicle_type: FormData["vehicle_type"] | "";
};

export type VehicleModalProps = {
  isOpen: boolean;
  mode: "create" | "edit";
  vehicle: Vehicle | null;
  categories: { id: string; name: string }[];
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (data: FormData) => Promise<{ error?: { code: string; message: string } } | true>;
};

export default function VehicleModal({
  isOpen,
  mode,
  vehicle,
  categories,
  isSubmitting,
  onClose,
  onSubmit,
}: VehicleModalProps): JSX.Element {
  const {
    register,
    handleSubmit,
    setError,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<VehicleFormValues>({
    // @ts-expect-error - zodResolver infers FormData (requires a valid enum) but we use VehicleFormValues (allows "" for the initial empty state)
    resolver: zodResolver(formSchema),
    defaultValues: {
      plate_number: "",
      vehicle_type: "",
      vehicle_category: "",
      length_cm: null,
      width_cm: null,
      height_cm: null,
      volume_m3: null,
      supplier_id: null,
    },
  });

  const vehicleType = watch("vehicle_type");

  // Reset supplier_id if type changes to internal
  useEffect(() => {
    if (vehicleType === "internal") {
      setValue("supplier_id", null);
    }
  }, [vehicleType, setValue]);

  useEffect(() => {
    if (isOpen) {
      if (mode === "edit" && vehicle) {
        const categoryId = categories.find(
          (c) => c.id === vehicle.vehicle_category || c.name === vehicle.vehicle_category,
        )?.id;
        reset({
          plate_number: vehicle.plate_number,
          vehicle_type: vehicle.vehicle_type,
          vehicle_category: categoryId || vehicle.vehicle_category || "",
          length_cm: vehicle.length_cm ?? null,
          width_cm: vehicle.width_cm ?? null,
          height_cm: vehicle.height_cm ?? null,
          volume_m3: vehicle.volume_m3 ?? null,
          supplier_id: vehicle.supplier_id || null,
        });
      } else {
        reset({
          plate_number: "",
          vehicle_type: "",
          vehicle_category: "",
          length_cm: null,
          width_cm: null,
          height_cm: null,
          volume_m3: null,
          supplier_id: null,
        });
      }
    }
  }, [isOpen, mode, vehicle, categories, reset]);

  const onFormSubmit: SubmitHandler<VehicleFormValues> = async (data) => {
    if (data.vehicle_type === "") return; // Should never happen due to zod validation

    // Client-side validation for external supplier
    if (data.vehicle_type === "external" && !data.supplier_id) {
      setError("supplier_id", {
        type: "manual",
        message: "Pemasok wajib diisi untuk kendaraan eksternal",
      });
      return;
    }

    const result = await onSubmit({ ...data, vehicle_type: data.vehicle_type });
    if (result && typeof result === "object" && result.error) {
      if (result.error.code === "DUPLICATE_VEHICLE_PLATE" || result.error.code === "CONFLICT") {
        setError("plate_number", { type: "server", message: "Nopol Kendaraan sudah tersimpan" });
      } else if (result.error.code === "MISSING_SUPPLIER") {
        setError("supplier_id", {
          type: "server",
          message: "Pemasok harus dipilih untuk kendaraan eksternal",
        });
      }
    }
  };

  return (
    <SideModal
      isOpen={isOpen}
      onClose={onClose}
      title={mode === "create" ? "Tambah Kendaraan Baru" : "Edit Kendaraan"}
      subtitle="Silakan isi form di bawah dengan benar"
      isSubmitting={isSubmitting}
      submitLabel="Simpan"
      cancelLabel="Batal"
      formId="vehicle-form"
    >
      {/* @ts-expect-error - React-hook-form type inference struggles with the intersection type VehicleFormValues */}
      <form id="vehicle-form" onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
        <Input
          label="Nopol Kendaraan"
          mandatory
          placeholder="Contoh: B 9898 AKK"
          {...register("plate_number")}
          error={errors.plate_number?.message}
          disabled={isSubmitting}
          maxLength={20}
        />

        <div className="grid grid-cols-3 gap-4">
          <Input
            label="P (CM)"
            type="number"
            placeholder="0"
            {...register("length_cm", {
              setValueAs: (v) => (v === "" || v === null || isNaN(Number(v)) ? null : Number(v)),
            })}
            error={errors.length_cm?.message}
            disabled={isSubmitting}
            onWheel={(e) => (e.target as HTMLInputElement).blur()}
          />
          <Input
            label="L (CM)"
            type="number"
            placeholder="0"
            {...register("width_cm", {
              setValueAs: (v) => (v === "" || v === null || isNaN(Number(v)) ? null : Number(v)),
            })}
            error={errors.width_cm?.message}
            disabled={isSubmitting}
            onWheel={(e) => (e.target as HTMLInputElement).blur()}
          />
          <Input
            label="T (CM)"
            type="number"
            placeholder="0"
            {...register("height_cm", {
              setValueAs: (v) => (v === "" || v === null || isNaN(Number(v)) ? null : Number(v)),
            })}
            error={errors.height_cm?.message}
            disabled={isSubmitting}
            onWheel={(e) => (e.target as HTMLInputElement).blur()}
          />
        </div>

        <Input
          label="Volume (M3)"
          type="number"
          step="any"
          placeholder="0"
          {...register("volume_m3", {
            setValueAs: (v) => (v === "" || v === null || isNaN(Number(v)) ? null : Number(v)),
          })}
          error={errors.volume_m3?.message}
          disabled={isSubmitting}
          onWheel={(e) => (e.target as HTMLInputElement).blur()}
        />

        <Select
          label="Jenis Kendaraan"
          mandatory
          placeholder="Pilih Jenis"
          options={categories.map((c) => ({ label: c.name, value: c.id }))}
          {...register("vehicle_category")}
          error={errors.vehicle_category?.message}
          disabled={isSubmitting}
        />

        <Select
          label="Kategori Kendaraan"
          mandatory
          placeholder="Pilih Kategori"
          options={[
            { label: "Internal", value: "internal" },
            { label: "External", value: "external" },
          ]}
          {...register("vehicle_type")}
          error={errors.vehicle_type?.message}
          disabled={isSubmitting}
        />

        <AutocompleteField
          label="Nama Pemasok Kendaraan"
          mandatory={vehicleType === "external"}
          placeholder="Pilih Pemasok"
          value={watch("supplier_id") || ""}
          onChange={(id) => setValue("supplier_id", id)}
          fetcher={vehiclesApi.searchSuppliers}
          displayKey="name"
          hideCode
          error={errors.supplier_id?.message}
          disabled={vehicleType === "internal" || isSubmitting}
          disabledTooltip="Pemasok tidak perlu diisi untuk kendaraan internal"
          direction="up"
          initialLabel={mode === "edit" && vehicle?.supplier_name ? vehicle.supplier_name : ""}
        />
      </form>
    </SideModal>
  );
}
