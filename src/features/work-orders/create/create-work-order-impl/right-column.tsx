import type { JSX } from "react";
import { Controller } from "react-hook-form";
import type { UseFormReturn } from "react-hook-form";
import { Input } from "@/components/input";
import { Select } from "@/components/dropdown";
import { AutocompleteField } from "@/components/forms/autocomplete-field";
import type { CreateWorkOrderRequest } from "@/modules/work-orders/create/create.schema";

type RightColumnProps = {
  form: UseFormReturn<CreateWorkOrderRequest>;
  draftLabels: Record<string, string>;
  updateLabel: (field: string, label: string | null) => void;
  isTruckingOnly: boolean;
  hasTravelAllowance: boolean;
  allowanceAmount: number | null;
  isLoadingAllowance: boolean;
};

export function RightColumn({
  form,
  draftLabels,
  updateLabel,
  isTruckingOnly,
  hasTravelAllowance,
  allowanceAmount,
  isLoadingAllowance,
}: RightColumnProps): JSX.Element {
  const getAllowanceDisplayValue = () => {
    if (isLoadingAllowance) return "";
    if (hasTravelAllowance && allowanceAmount !== null) {
      return `Rp ${allowanceAmount.toLocaleString("id-ID")}`;
    }
    return "Rp 0";
  };

  return (
    <div className="space-y-5">
      <Select
        layout="horizontal"
        label="Kategori Kendaraan"
        placeholder="Pilih kategori kendaraan..."
        mandatory={true}
        defaultValue=""
        {...form.register("vehicle_type")}
        error={form.formState.errors.vehicle_type?.message}
        options={[
          { label: "Internal", value: "internal" },
          { label: "External", value: "external" },
        ]}
      />

      <Controller
        name="vehicle_id"
        control={form.control}
        render={({ field }) => {
          const vehicleType = form.watch("vehicle_type");
          return (
            <AutocompleteField
              hideCode
              layout="horizontal"
              label="Nopol Kendaraan"
              placeholder="Ketik no. polisi kendaraan..."
              resource="vehicles"
              filter={{
                exclude_ongoing: "true",
                ...(vehicleType ? { vehicle_type: vehicleType } : {}),
              }}
              displayKey="plate_number"
              value={field.value ?? ""}
              initialLabel={draftLabels.vehicle_id}
              disabled={!vehicleType}
              disabledTooltip="Pilih kategori kendaraan terlebih dahulu"
              onChange={(id, row) => {
                field.onChange(id || undefined);
                const label = row && typeof row.plate_number === "string" ? row.plate_number : null;
                updateLabel("vehicle_id", label);
              }}
              error={form.formState.errors.vehicle_id ? "Wajib dipilih dari daftar" : undefined}
              mandatory={true}
            />
          );
        }}
      />

      <Controller
        name="driver_id"
        control={form.control}
        render={({ field }) => (
          <AutocompleteField
            hideCode
            layout="horizontal"
            label="Nama Sopir"
            placeholder="Ketik nama sopir..."
            resource="drivers"
            filter={{ exclude_ongoing: "true" }}
            value={field.value ?? ""}
            initialLabel={draftLabels.driver_id}
            onChange={(id, row) => {
              field.onChange(id || undefined);
              const label = row && typeof row.name === "string" ? row.name : null;
              updateLabel("driver_id", label);
            }}
            error={form.formState.errors.driver_id ? "Wajib dipilih dari daftar" : undefined}
            mandatory={true}
          />
        )}
      />

      <Input
        layout="horizontal"
        label="No. Surat Jalan"
        placeholder="Ketik no. surat jalan..."
        mandatory={true}
        {...form.register("delivery_note_number")}
        error={form.formState.errors.delivery_note_number?.message}
      />

      <Input
        layout="horizontal"
        label={
          <>
            Nomor DO
            {isTruckingOnly && (
              <span className="text-xs text-gray-400 font-normal whitespace-nowrap ml-1.5">
                (opsional)
              </span>
            )}
          </>
        }
        placeholder="Ketik nomor DO..."
        mandatory={!isTruckingOnly}
        {...form.register("delivery_order_number")}
        error={form.formState.errors.delivery_order_number?.message}
      />

      <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 w-full">
        <div className="text-sm text-gray-700 sm:w-52 sm:shrink-0 flex items-center gap-2">
          <input
            type="checkbox"
            aria-label="Uang Jalan Dimuka"
            checked={hasTravelAllowance}
            className="w-5 h-5 accent-primary cursor-pointer rounded border-gray-300 shrink-0"
            {...form.register("has_travel_allowance")}
          />

          <span className="text-gray-700 whitespace-nowrap">Uang Jalan Dimuka</span>
          <span className="text-xs text-gray-400 whitespace-nowrap font-normal">(opsional)</span>
        </div>
        <div className="flex-1 min-w-0">
          <input
            type="text"
            placeholder={isLoadingAllowance ? "Menghitung..." : undefined}
            disabled={!hasTravelAllowance}
            value={getAllowanceDisplayValue()}
            aria-label="Nominal uang jalan"
            readOnly
            className={`w-full border rounded px-3 py-2 text-sm placeholder-gray-400 focus:outline-none transition-colors ${
              !hasTravelAllowance
                ? "bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed"
                : "bg-gray-50 text-gray-700 border-gray-300 cursor-default"
            }`}
          />
        </div>
      </div>
    </div>
  );
}
