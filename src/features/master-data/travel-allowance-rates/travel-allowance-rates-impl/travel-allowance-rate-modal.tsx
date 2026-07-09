"use client";

import type { JSX } from "react";
import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "@/lib/zod";
import { travelAllowanceRateCreateSchema } from "@/modules/master-data/master-data.schema";
import type { TravelAllowanceRate } from "@/modules/master-data/master-data.schema";
import { Input } from "@/components/input";
import { SideModal } from "@/components/side-modal";
import { AutocompleteField } from "@/components/forms/autocomplete-field";
import { Select } from "@/components/dropdown";
import { travelAllowanceRatesApi } from "../travel-allowance-rates.api";
import { locationsApi } from "@/features/master-data/locations/locations.api";

const formSchema = z
  .object({
    origin_location_id: travelAllowanceRateCreateSchema.shape.origin_location_id,
    destination_location_id: travelAllowanceRateCreateSchema.shape.destination_location_id,
    vehicle_category: travelAllowanceRateCreateSchema.shape.vehicle_category,
    amount: z
      .string()
      .min(1, "Uang Jalan wajib diisi")
      .refine(
        (val) => !isNaN(Number(val)) && Number(val) >= 0,
        "Uang Jalan harus berupa angka positif",
      ),
  })
  .superRefine((data, ctx) => {
    if (data.origin_location_id === data.destination_location_id) {
      const message = "Lokasi Asal dan Lokasi Tujuan harus berbeda";
      ctx.addIssue({ code: z.ZodIssueCode.custom, message, path: ["origin_location_id"] });
      ctx.addIssue({ code: z.ZodIssueCode.custom, message, path: ["destination_location_id"] });
    }
  });
export type FormData = z.infer<typeof formSchema>;

export type TravelAllowanceRateModalProps = {
  isOpen: boolean;
  mode: "create" | "edit";
  rate: TravelAllowanceRate | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (data: FormData) => Promise<{ error?: { code: string; message: string } } | true>;
};

export default function TravelAllowanceRateModal({
  isOpen,
  mode,
  rate,
  isSubmitting,
  onClose,
  onSubmit,
}: TravelAllowanceRateModalProps): JSX.Element {
  const [vehicleCategories, setVehicleCategories] = useState<{ label: string; value: string }[]>(
    [],
  );

  const {
    register,
    handleSubmit,
    setError,
    reset,
    control,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      origin_location_id: "",
      destination_location_id: "",
      vehicle_category: "",
      amount: "",
    },
  });

  useEffect(() => {
    async function fetchCategories() {
      const res = await travelAllowanceRatesApi.getVehicleCategories();
      if (res.ok) {
        setVehicleCategories(res.data.map((cat) => ({ label: cat.name, value: cat.name })));
      }
    }
    fetchCategories();
  }, []);

  useEffect(() => {
    if (mode === "edit" && rate) {
      reset({
        origin_location_id: rate.origin_location.id,
        destination_location_id: rate.destination_location.id,
        vehicle_category: rate.vehicle_category,
        amount: rate.amount,
      });
    } else {
      reset({
        origin_location_id: "",
        destination_location_id: "",
        vehicle_category: "",
        amount: "",
      });
    }
  }, [mode, rate, reset]);

  const onFormSubmit = async (data: FormData): Promise<void> => {
    const result = await onSubmit(data);
    if (result && typeof result === "object" && result.error) {
      if (
        result.error.code === "DUPLICATE_TRAVEL_ALLOWANCE_RULE" ||
        result.error.code === "CONFLICT"
      ) {
        setError("root", { type: "server", message: "Aturan Uang Jalan sudah tersimpan" });
      } else {
        setError("root", {
          type: "server",
          message: result.error.message || "Gagal menyimpan data",
        });
      }
    }
  };

  const fetchLocations = async (query: string) => {
    const res = await locationsApi.getLocationsRaw(1, 20, query);
    return res.ok ? res.data.items : [];
  };

  return (
    <SideModal
      isOpen={isOpen}
      onClose={onClose}
      title={mode === "create" ? "Tambah Uang Jalan" : "Edit Uang Jalan"}
      subtitle="Silakan isi form di bawah dengan benar"
      isSubmitting={isSubmitting}
      submitLabel="Simpan"
      cancelLabel="Batal"
      formId="travel-allowance-rate-form"
    >
      <form
        id="travel-allowance-rate-form"
        onSubmit={handleSubmit(onFormSubmit)}
        className="space-y-4"
      >
        {errors.root && (
          <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm">{errors.root.message}</div>
        )}

        <Controller
          name="origin_location_id"
          control={control}
          render={({ field }) => (
            <AutocompleteField
              label="Lokasi Asal"
              mandatory
              placeholder="Cth: Plant..."
              resource="locations"
              fetcher={fetchLocations}
              value={field.value}
              onChange={(id) => field.onChange(id)}
              error={errors.origin_location_id?.message}
              disabled={isSubmitting}
              initialLabel={
                mode === "edit" && rate
                  ? `${rate.origin_location.code} - ${rate.origin_location.name}`
                  : ""
              }
              displayKey="name"
            />
          )}
        />

        <Controller
          name="destination_location_id"
          control={control}
          render={({ field }) => (
            <AutocompleteField
              label="Lokasi Tujuan"
              mandatory
              placeholder="Cth: Plant..."
              resource="locations"
              fetcher={fetchLocations}
              value={field.value}
              onChange={(id) => field.onChange(id)}
              error={errors.destination_location_id?.message}
              disabled={isSubmitting}
              initialLabel={
                mode === "edit" && rate
                  ? `${rate.destination_location.code} - ${rate.destination_location.name}`
                  : ""
              }
              displayKey="name"
            />
          )}
        />

        <Controller
          name="vehicle_category"
          control={control}
          render={({ field }) => (
            <Select
              label="Kategori Kendaraan"
              mandatory
              options={vehicleCategories}
              placeholder="Pilih Kategori Kendaraan"
              value={field.value}
              onChange={(e) => field.onChange(e.target.value)}
              error={errors.vehicle_category?.message}
              disabled={isSubmitting}
            />
          )}
        />

        <Input
          label="Uang Jalan"
          mandatory
          type="number"
          placeholder="Cth: 500000"
          {...register("amount")}
          error={errors.amount?.message}
          disabled={isSubmitting}
        />
      </form>
    </SideModal>
  );
}
