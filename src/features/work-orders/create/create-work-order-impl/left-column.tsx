import type { JSX } from "react";
import { Controller } from "react-hook-form";
import type { UseFormReturn } from "react-hook-form";
import { Input } from "@/components/input";
import { Select } from "@/components/dropdown";
import { AutocompleteField } from "@/components/forms/autocomplete-field";
import type { CreateWorkOrderRequest } from "@/modules/work-orders/create/create.schema";

type LeftColumnProps = {
  form: UseFormReturn<CreateWorkOrderRequest>;
  draftLabels: Record<string, string>;
  updateLabel: (field: string, label: string | null) => void;
  isTruckingOnly: boolean;
};

export function LeftColumn({
  form,
  draftLabels,
  updateLabel,
  isTruckingOnly,
}: LeftColumnProps): JSX.Element {
  return (
    <div className="space-y-5">
      <Input
        layout="horizontal"
        type="date"
        label="Tanggal SPK"
        mandatory={true}
        readOnly
        className="read-only:bg-gray-100 read-only:text-gray-500 read-only:cursor-not-allowed read-only:focus:ring-0"
        {...form.register("order_date")}
        error={form.formState.errors.order_date?.message}
      />

      <Select
        layout="horizontal"
        label="Jenis Order"
        placeholder="Pilih jenis order..."
        mandatory={true}
        defaultValue=""
        {...form.register("order_type")}
        error={form.formState.errors.order_type?.message}
        options={[
          { label: "Trucking Only", value: "trucking_only" },
          { label: "Trucking & Material", value: "trucking_material" },
        ]}
      />

      <Controller
        name="customer_id"
        control={form.control}
        render={({ field }) => (
          <AutocompleteField
            hideCode
            layout="horizontal"
            label="Nama Pelanggan"
            placeholder="Ketik nama pelanggan..."
            resource="customers"
            value={field.value ?? ""}
            initialLabel={draftLabels.customer_id}
            onChange={(id, row) => {
              field.onChange(id || undefined);
              const label = row && typeof row.name === "string" ? row.name : null;
              updateLabel("customer_id", label);
            }}
            error={form.formState.errors.customer_id ? "Wajib dipilih dari daftar" : undefined}
            mandatory={true}
          />
        )}
      />

      <Controller
        name="origin_location_id"
        control={form.control}
        render={({ field }) => (
          <AutocompleteField
            hideCode
            layout="horizontal"
            label="Lokasi Asal"
            placeholder="Ketik lokasi asal..."
            resource="locations"
            value={field.value ?? ""}
            initialLabel={draftLabels.origin_location_id}
            onChange={(id, row) => {
              field.onChange(id || undefined);
              const label = row && typeof row.name === "string" ? row.name : null;
              updateLabel("origin_location_id", label);
            }}
            error={
              form.formState.errors.origin_location_id ? "Wajib dipilih dari daftar" : undefined
            }
            mandatory={true}
          />
        )}
      />

      <Controller
        name="destination_location_id"
        control={form.control}
        render={({ field }) => (
          <AutocompleteField
            hideCode
            layout="horizontal"
            label="Lokasi Tujuan"
            placeholder="Ketik lokasi tujuan..."
            resource="locations"
            value={field.value ?? ""}
            initialLabel={draftLabels.destination_location_id}
            onChange={(id, row) => {
              field.onChange(id || undefined);
              const label = row && typeof row.name === "string" ? row.name : null;
              updateLabel("destination_location_id", label);
            }}
            error={
              form.formState.errors.destination_location_id
                ? "Wajib dipilih dari daftar"
                : undefined
            }
            mandatory={true}
          />
        )}
      />

      <Controller
        name="material_id"
        control={form.control}
        render={({ field }) => (
          <AutocompleteField
            hideCode
            layout="horizontal"
            label={
              <>
                Nama Material
                {isTruckingOnly && (
                  <span className="text-xs text-gray-400 font-normal whitespace-nowrap ml-1.5">
                    (opsional)
                  </span>
                )}
              </>
            }
            placeholder="Ketik nama material..."
            resource="materials"
            value={field.value ?? ""}
            initialLabel={draftLabels.material_id}
            onChange={(id, row) => {
              field.onChange(id || undefined);
              const label = row && typeof row.name === "string" ? row.name : null;
              updateLabel("material_id", label);

              // setTimeout so that our manual errors are not overwritten/deleted by RHF
              setTimeout(() => {
                if (!isTruckingOnly && !id) {
                  form.setError("material_id", {
                    type: "manual",
                    message: "Wajib dipilih dari daftar",
                  });
                } else if (id) {
                  form.clearErrors("material_id");
                }
              }, 0);
            }}
            error={form.formState.errors.material_id ? "Wajib dipilih dari daftar" : undefined}
            mandatory={!isTruckingOnly}
          />
        )}
      />
    </div>
  );
}
