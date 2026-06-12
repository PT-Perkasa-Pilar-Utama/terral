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

type EditLeftColumnProps = {
  form: UseFormReturn<EditFormValues>;
  editableFields: ReadonlySet<EditableFieldKey>;
  editingFields: ReadonlySet<string>;
  onToggleFieldAction: (field: string) => void;
  draftLabels: Record<string, string>;
  updateLabelAction: (field: string, label: string | null) => void;
  isTruckingOnly: boolean;
};

export function EditLeftColumn({
  form,
  editableFields,
  editingFields,
  onToggleFieldAction,
  draftLabels,
  updateLabelAction,
  isTruckingOnly,
}: EditLeftColumnProps): JSX.Element {
  return (
    <div className="space-y-5">
      <EditableField
        isEditing={editingFields.has("order_date")}
        canEdit={editableFields.has("order_date")}
        onToggleEditAction={() => onToggleFieldAction("order_date")}
        disabledEditButton={editingFields.size > 0 && !editingFields.has("order_date")}
      >
        <Controller
          name="order_date"
          control={form.control}
          render={({ field }) => (
            <Input
              layout="horizontal"
              type="date"
              label="Tanggal Order"
              mandatory
              disabled={!editingFields.has("order_date")}
              {...field}
              error={form.formState.errors.order_date?.message}
            />
          )}
        />
      </EditableField>

      <EditableField
        isEditing={editingFields.has("order_type")}
        canEdit={editableFields.has("order_type")}
        onToggleEditAction={() => onToggleFieldAction("order_type")}
        lockedReason="Hanya Super Admin yang dapat mengedit Jenis Order"
        disabledEditButton={editingFields.size > 0 && !editingFields.has("order_type")}
      >
        <Controller
          name="order_type"
          control={form.control}
          render={({ field }) => (
            <Select
              layout="horizontal"
              label="Jenis Order"
              placeholder="Pilih jenis order..."
              mandatory
              disabled={!editingFields.has("order_type")}
              {...field}
              error={form.formState.errors.order_type?.message}
              options={[
                { label: "Trucking Only", value: "trucking_only" },
                { label: "Trucking & Material", value: "trucking_material" },
              ]}
            />
          )}
        />
      </EditableField>

      <EditableField
        isEditing={editingFields.has("customer_id")}
        canEdit={editableFields.has("customer_id")}
        onToggleEditAction={() => onToggleFieldAction("customer_id")}
        disabledEditButton={editingFields.size > 0 && !editingFields.has("customer_id")}
      >
        <Controller
          name="customer_id"
          control={form.control}
          render={({ field }) => (
            <AutocompleteField
              layout="horizontal"
              label="Nama Pelanggan"
              placeholder="Ketik nama pelanggan..."
              resource="customers"
              value={field.value ?? ""}
              initialLabel={draftLabels.customer_id}
              disabled={!editingFields.has("customer_id")}
              onChange={(id, row) => {
                field.onChange(id || undefined);
                const label = row && typeof row.name === "string" ? row.name : null;
                updateLabelAction("customer_id", label);
              }}
              error={form.formState.errors.customer_id ? "Wajib dipilih dari daftar" : undefined}
              mandatory
            />
          )}
        />
      </EditableField>

      <EditableField
        isEditing={editingFields.has("origin_location_id")}
        canEdit={editableFields.has("origin_location_id")}
        onToggleEditAction={() => onToggleFieldAction("origin_location_id")}
        disabledEditButton={editingFields.size > 0 && !editingFields.has("origin_location_id")}
      >
        <Controller
          name="origin_location_id"
          control={form.control}
          render={({ field }) => (
            <AutocompleteField
              layout="horizontal"
              label="Lokasi Asal"
              placeholder="Ketik lokasi asal..."
              resource="locations"
              filter={{ type: "origin,bidirectional" }}
              value={field.value ?? ""}
              initialLabel={draftLabels.origin_location_id}
              disabled={!editingFields.has("origin_location_id")}
              onChange={(id, row) => {
                field.onChange(id || undefined);
                const label = row && typeof row.name === "string" ? row.name : null;
                updateLabelAction("origin_location_id", label);
              }}
              error={
                form.formState.errors.origin_location_id ? "Wajib dipilih dari daftar" : undefined
              }
              mandatory
            />
          )}
        />
      </EditableField>

      <EditableField
        isEditing={editingFields.has("destination_location_id")}
        canEdit={editableFields.has("destination_location_id")}
        onToggleEditAction={() => onToggleFieldAction("destination_location_id")}
        disabledEditButton={editingFields.size > 0 && !editingFields.has("destination_location_id")}
      >
        <Controller
          name="destination_location_id"
          control={form.control}
          render={({ field }) => (
            <AutocompleteField
              layout="horizontal"
              label="Lokasi Tujuan"
              placeholder="Ketik lokasi tujuan..."
              resource="locations"
              filter={{ type: "destination,bidirectional" }}
              value={field.value ?? ""}
              initialLabel={draftLabels.destination_location_id}
              disabled={!editingFields.has("destination_location_id")}
              onChange={(id, row) => {
                field.onChange(id || undefined);
                const label = row && typeof row.name === "string" ? row.name : null;
                updateLabelAction("destination_location_id", label);
              }}
              error={
                form.formState.errors.destination_location_id
                  ? "Wajib dipilih dari daftar"
                  : undefined
              }
              mandatory
            />
          )}
        />
      </EditableField>

      <EditableField
        isEditing={editingFields.has("material_id")}
        canEdit={editableFields.has("material_id")}
        onToggleEditAction={() => onToggleFieldAction("material_id")}
        disabledEditButton={editingFields.size > 0 && !editingFields.has("material_id")}
      >
        <Controller
          name="material_id"
          control={form.control}
          render={({ field }) => (
            <AutocompleteField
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
              disabled={!editingFields.has("material_id")}
              onChange={(id, row) => {
                field.onChange(id || undefined);
                const label = row && typeof row.name === "string" ? row.name : null;
                updateLabelAction("material_id", label);
              }}
              error={form.formState.errors.material_id ? "Wajib dipilih dari daftar" : undefined}
              mandatory={!isTruckingOnly}
            />
          )}
        />
      </EditableField>
    </div>
  );
}
