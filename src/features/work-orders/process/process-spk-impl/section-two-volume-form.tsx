"use client";

import type { JSX } from "react";
import type { UseFormReturn } from "react-hook-form";
import { Save, Loader2 } from "lucide-react";
import Button from "@/components/button";
import { Input } from "@/components/input";
import type { VolumeFormValues, ComputedVolumes } from "./use-volume-form";

export type SectionTwoVolumeFormProps = {
  form: UseFormReturn<VolumeFormValues>;
  computed: ComputedVolumes;
  isSaving: boolean;
  isSaved?: boolean;
  onSaveAction: () => Promise<void>;
  onFieldChangeAction: (name: keyof VolumeFormValues, value: number) => void;
};

function ReadOnlyCell({
  value,
  className = "",
}: {
  value: number | string;
  className?: string;
}): JSX.Element {
  return <span className={`text-gray-900 tabular-nums ${className}`}>{value}</span>;
}

function InputCell({
  form,
  name,
  placeholder,
  onAutoFill,
}: {
  form: UseFormReturn<VolumeFormValues>;
  name: keyof VolumeFormValues;
  placeholder?: string;
  onAutoFill?: (name: keyof VolumeFormValues, value: number) => void;
}): JSX.Element {
  const error = form.formState.errors[name];
  const registration = form.register(name, { valueAsNumber: true });

  return (
    <Input
      type="number"
      placeholder={placeholder}
      error={error?.message}
      className="border-0! p-0! ring-0! shadow-none! focus:ring-0! w-full text-gray-900 tabular-nums bg-transparent"
      {...registration}
      onChange={(e) => {
        registration.onChange(e);
        if (onAutoFill) {
          const val = e.target.valueAsNumber;
          if (!isNaN(val)) {
            onAutoFill(name, val);
          }
        }
      }}
    />
  );
}

export function SectionTwoVolumeForm({
  form,
  computed,
  isSaving,
  isSaved,
  onSaveAction,
  onFieldChangeAction,
}: SectionTwoVolumeFormProps): JSX.Element {
  return (
    <div className="pt-4 space-y-6">
      <div className="overflow-x-auto">
        <div className="border-y border-gray-200 overflow-hidden min-w-175">
          <table className="w-full min-w-175 text-xs md:text-sm text-left table-fixed">
            <tbody className="divide-y divide-gray-200">
              <tr className="divide-x divide-gray-200">
                <td className="px-6 py-3 text-gray-600 w-1/3">Tanggal Selesai</td>
                <td className="px-6 py-3 w-1/3">
                  <Input
                    type="date"
                    className="border-0! p-0! ring-0! shadow-none! focus:ring-0! w-full text-gray-900 bg-transparent"
                    error={form.formState.errors.completion_date?.message}
                    {...form.register("completion_date")}
                  />
                </td>
                <td className="px-6 py-3 w-1/3 bg-white"></td>
              </tr>

              <tr className="divide-x divide-gray-200">
                <td className="px-6 py-3 text-gray-600">Unit Satuan Angkut</td>
                <td className="px-6 py-3 text-gray-600">Tonase (Ton)</td>
                <td className="px-6 py-3 text-gray-600">Kubikasi (M3)</td>
              </tr>

              <tr className="divide-x divide-gray-200">
                <td className="px-6 py-3 text-gray-600">Density</td>
                <td className="px-6 py-3">
                  <InputCell
                    form={form}
                    name="density_tons"
                    placeholder="Masukkan density"
                    onAutoFill={onFieldChangeAction}
                  />
                </td>
                <td className="px-6 py-3">
                  <InputCell
                    form={form}
                    name="density_m3"
                    placeholder="Masukkan density"
                    onAutoFill={onFieldChangeAction}
                  />
                </td>
              </tr>

              <tr className="divide-x divide-gray-200">
                <td className="px-6 py-3 text-gray-600">Volume Loading</td>
                <td className="px-6 py-3">
                  <InputCell
                    form={form}
                    name="loading_volume_tons"
                    placeholder="Masukkan volume"
                    onAutoFill={onFieldChangeAction}
                  />
                </td>
                <td className="px-6 py-3">
                  <InputCell
                    form={form}
                    name="loading_volume_m3"
                    placeholder="Masukkan volume"
                    onAutoFill={onFieldChangeAction}
                  />
                </td>
              </tr>

              <tr className="divide-x divide-gray-200">
                <td className="px-6 py-3 text-gray-600">Volume Unloading</td>
                <td className="px-6 py-3">
                  <InputCell
                    form={form}
                    name="unloading_volume_tons"
                    placeholder="Masukkan volume"
                    onAutoFill={onFieldChangeAction}
                  />
                </td>
                <td className="px-6 py-3">
                  <InputCell
                    form={form}
                    name="unloading_volume_m3"
                    placeholder="Masukkan volume"
                    onAutoFill={onFieldChangeAction}
                  />
                </td>
              </tr>

              <tr className="divide-x divide-gray-200">
                <td className="px-6 py-3 text-gray-600">Selisih Volume</td>
                <td className="px-6 py-3">
                  <ReadOnlyCell value={computed.volume_difference_tons} className="font-semibold" />
                </td>
                <td className="px-6 py-3">
                  <ReadOnlyCell value={computed.volume_difference_m3} className="font-semibold" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {!(isSaved && !form.formState.isDirty) && (
        <div className="flex justify-end pr-4">
          <Button
            type="button"
            variant="primary"
            onClick={onSaveAction}
            disabled={!form.formState.isValid || isSaving}
            title={!form.formState.isValid ? "Lengkapi semua field untuk menyimpan" : undefined}
          >
            {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            {isSaving ? "Menyimpan..." : "Simpan"}
          </Button>
        </div>
      )}
    </div>
  );
}
