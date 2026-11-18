"use client";

import type { JSX } from "react";
import { Controller } from "react-hook-form";
import type { UseFormReturn } from "react-hook-form";
import { Input } from "@/components/input";
import { Select } from "@/components/dropdown";
import { AutocompleteField } from "@/components/forms/autocomplete-field";
import type { EditFormValues } from "../edit-spk.presenter";
import type { EditableFieldKey } from "./field-permissions";
import { EditableField } from "./editable-field";

type EditRightColumnProps = {
  form: UseFormReturn<EditFormValues>;
  editableFields: ReadonlySet<EditableFieldKey>;
  editingFields: ReadonlySet<string>;
  onToggleFieldAction: (field: string) => void;
  draftLabels: Record<string, string>;
  updateLabelAction: (field: string, label: string | null) => void;
  isTruckingOnly: boolean;
  hasTravelAllowance: boolean;
  allowanceAmount: number | null;
  isLoadingAllowance: boolean;
  canEditAllowanceAmount: boolean;
  canEditTravelAllowanceToggle: boolean;
  onAllowanceAmountChangeAction: (amount: number) => void;
  status: string;
  userRole: string;
};

export function EditRightColumn({
  form,
  editableFields,
  editingFields,
  onToggleFieldAction,
  draftLabels,
  updateLabelAction,
  isTruckingOnly,
  hasTravelAllowance,
  allowanceAmount,
  isLoadingAllowance,
  canEditAllowanceAmount,
  canEditTravelAllowanceToggle,
  onAllowanceAmountChangeAction,
  status,
  userRole,
}: EditRightColumnProps): JSX.Element {
  const getAllowanceDisplayValue = (): string => {
    if (isLoadingAllowance) return "";
    if (hasTravelAllowance && allowanceAmount !== null) {
      return `Rp ${allowanceAmount.toLocaleString("id-ID")}`;
    }
    return "Rp 0";
  };

  return (
    <div className="space-y-5">
      <EditableField
        isEditing={editingFields.has("vehicle_type")}
        canEdit={editableFields.has("vehicle_type")}
        onToggleEditAction={() => onToggleFieldAction("vehicle_type")}
        disabledEditButton={editingFields.size > 0 && !editingFields.has("vehicle_type")}
      >
        <Controller
          name="vehicle_type"
          control={form.control}
          render={({ field }) => (
            <Select
              layout="horizontal"
              label="Jenis Kendaraan"
              placeholder="Pilih jenis kendaraan..."
              mandatory
              disabled={!editingFields.has("vehicle_type")}
              {...field}
              error={form.formState.errors.vehicle_type?.message}
              options={[
                { label: "Internal", value: "internal" },
                { label: "External", value: "external" },
              ]}
            />
          )}
        />
      </EditableField>

      <EditableField
        isEditing={editingFields.has("vehicle_id")}
        canEdit={editableFields.has("vehicle_id")}
        onToggleEditAction={() => onToggleFieldAction("vehicle_id")}
        lockedReason="Hanya Super Admin yang dapat mengedit Nopol Kendaraan"
        disabledEditButton={editingFields.size > 0 && !editingFields.has("vehicle_id")}
      >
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
                disabled={!editingFields.has("vehicle_id") || !vehicleType}
                disabledTooltip={!vehicleType ? "Pilih jenis kendaraan terlebih dahulu" : undefined}
                onChange={(id, row) => {
                  field.onChange(id || undefined);
                  updateLabelAction(
                    "vehicle_id",
                    row && typeof row.plate_number === "string" ? row.plate_number : null,
                  );
                }}
                error={form.formState.errors.vehicle_id ? "Wajib dipilih dari daftar" : undefined}
                mandatory
              />
            );
          }}
        />
      </EditableField>

      <EditableField
        isEditing={editingFields.has("driver_id")}
        canEdit={editableFields.has("driver_id")}
        onToggleEditAction={() => onToggleFieldAction("driver_id")}
        lockedReason="Hanya Super Admin yang dapat mengedit Nama Sopir"
        disabledEditButton={editingFields.size > 0 && !editingFields.has("driver_id")}
      >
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
              disabled={!editingFields.has("driver_id")}
              onChange={(id, row) => {
                field.onChange(id || undefined);
                const label = row && typeof row.name === "string" ? row.name : null;
                updateLabelAction("driver_id", label);
              }}
              error={form.formState.errors.driver_id ? "Wajib dipilih dari daftar" : undefined}
              mandatory
            />
          )}
        />
      </EditableField>

      <EditableField
        isEditing={editingFields.has("delivery_note_number")}
        canEdit={editableFields.has("delivery_note_number")}
        onToggleEditAction={() => onToggleFieldAction("delivery_note_number")}
        lockedReason="Hanya Super Admin yang dapat mengedit No. Surat Jalan"
        disabledEditButton={editingFields.size > 0 && !editingFields.has("delivery_note_number")}
      >
        <Input
          layout="horizontal"
          label="No. Surat Jalan"
          placeholder="Ketik no. surat jalan..."
          mandatory
          disabled={!editingFields.has("delivery_note_number")}
          {...form.register("delivery_note_number")}
          error={form.formState.errors.delivery_note_number?.message}
        />
      </EditableField>

      <EditableField
        isEditing={editingFields.has("delivery_order_number")}
        canEdit={editableFields.has("delivery_order_number")}
        onToggleEditAction={() => onToggleFieldAction("delivery_order_number")}
        lockedReason="Hanya Super Admin yang dapat mengedit Nomor DO"
        disabledEditButton={editingFields.size > 0 && !editingFields.has("delivery_order_number")}
      >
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
          disabled={!editingFields.has("delivery_order_number")}
          {...form.register("delivery_order_number")}
          error={form.formState.errors.delivery_order_number?.message}
        />
      </EditableField>

      <EditableField
        isEditing={editingFields.has("has_travel_allowance")}
        canEdit={canEditTravelAllowanceToggle}
        onToggleEditAction={() => onToggleFieldAction("has_travel_allowance")}
        lockedReason="Hanya Super Admin yang dapat mengedit Uang Jalan Dimuka"
        disabledEditButton={editingFields.size > 0 && !editingFields.has("has_travel_allowance")}
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 w-full">
          <div className="text-sm text-gray-700 sm:w-52 sm:shrink-0 flex items-center gap-2">
            <Controller
              name="has_travel_allowance"
              control={form.control}
              render={({ field }) => (
                <input
                  type="checkbox"
                  aria-label="Uang Jalan Dimuka"
                  checked={field.value}
                  onChange={(e) => field.onChange(e.target.checked)}
                  disabled={!editingFields.has("has_travel_allowance")}
                  className={`w-5 h-5 accent-primary rounded border-gray-300 shrink-0 ${
                    !editingFields.has("has_travel_allowance")
                      ? "cursor-not-allowed"
                      : "cursor-pointer"
                  }`}
                />
              )}
            />
            <span className="text-gray-700 whitespace-nowrap">Uang Jalan Dimuka</span>
            <span className="text-xs text-gray-400 whitespace-nowrap font-normal">(opsional)</span>
          </div>
          <div className="flex-1 min-w-0">
            {canEditAllowanceAmount && editingFields.has("has_travel_allowance") ? (
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">
                  Rp
                </span>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  placeholder="Masukkan nominal..."
                  value={allowanceAmount ?? ""}
                  onChange={(e) => {
                    const val = e.target.value === "" ? 0 : Number(e.target.value);
                    onAllowanceAmountChangeAction(val);
                  }}
                  aria-label="Nominal uang jalan"
                  className="w-full border rounded pl-9 pr-3 py-2 text-sm placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400 transition-colors bg-white text-gray-700 border-gray-300"
                />
              </div>
            ) : (
              <input
                type="text"
                placeholder={isLoadingAllowance ? "Menghitung..." : undefined}
                disabled
                value={getAllowanceDisplayValue()}
                aria-label="Nominal uang jalan"
                readOnly
                className="w-full border rounded px-3 py-2 text-sm placeholder-gray-400 focus:outline-none transition-colors bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed"
              />
            )}
          </div>
        </div>
      </EditableField>

      {status === "done" && userRole === "super_admin" && (
        <EditableField
          isEditing={editingFields.has("additional_travel_allowance_amount")}
          canEdit={false}
          onToggleEditAction={() => onToggleFieldAction("additional_travel_allowance_amount")}
          disabledEditButton={
            editingFields.size > 0 && !editingFields.has("additional_travel_allowance_amount")
          }
        >
          <Controller
            name="additional_travel_allowance_amount"
            control={form.control}
            render={({ field }) => (
              <Input
                layout="horizontal"
                label="Uang Jalan Tambahan"
                type="number"
                placeholder="Masukkan nominal..."
                disabled={!editingFields.has("additional_travel_allowance_amount")}
                {...field}
                value={field.value ?? ""}
                onChange={(e) => field.onChange(e.target.value === "" ? 0 : Number(e.target.value))}
                error={form.formState.errors.additional_travel_allowance_amount?.message}
              />
            )}
          />
        </EditableField>
      )}
    </div>
  );
}
