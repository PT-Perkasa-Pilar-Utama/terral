"use client";

import type { JSX } from "react";
import type { UseFormReturn } from "react-hook-form";
import { Save, Loader2 } from "lucide-react";
import Button from "@/components/button";
import { Input } from "@/components/input";
import type { VolumeFormValues } from "./use-volume-form";

type ComputedVolumes = {
  loading_volume_m3: number;
  unloading_volume_m3: number;
  volume_difference_tons: number;
  volume_difference_m3: number;
};

export type SectionTwoVolumeFormProps = {
  form: UseFormReturn<VolumeFormValues>;
  computed: ComputedVolumes;
  isSaving: boolean;
  onSaveAction: () => void;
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
  step,
}: {
  form: UseFormReturn<VolumeFormValues>;
  name: keyof VolumeFormValues;
  placeholder?: string;
  step?: string;
}): JSX.Element {
  const error = form.formState.errors[name];

  return (
    <Input
      type="number"
      step={step}
      placeholder={placeholder}
      error={error?.message}
      className="border-0! p-0! ring-0! shadow-none1 focus:ring-0! w-full text-gray-900 tabular-nums bg-transparent"
      {...form.register(name, { valueAsNumber: true })}
    />
  );
}

export function SectionTwoVolumeForm({
  form,
  computed,
  isSaving,
  onSaveAction,
}: SectionTwoVolumeFormProps): JSX.Element {
  return (
    <div className="pt-5 space-y-6">
      <div className="overflow-x-auto">
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full text-sm text-left table-fixed">
            <tbody className="divide-y divide-gray-200">
              <tr className="divide-x divide-gray-200">
                <td className="px-4 py-3 text-gray-600 w-1/3">Tanggal Selesai</td>
                <td className="px-4 py-3 w-1/3">
                  <Input
                    type="date"
                    className="border-0! p-0! ring-0! shadow-none1 focus:ring-0! w-full text-gray-900 bg-transparent"
                    error={form.formState.errors.completion_date?.message}
                    {...form.register("completion_date")}
                  />
                </td>
                <td className="px-4 py-3 w-1/3 bg-white"></td>
              </tr>

              <tr className="divide-x divide-gray-200">
                <td className="px-4 py-3 text-gray-600">Unit Satuan Angkut</td>
                <td className="px-4 py-3 text-gray-600">Tonase (Ton)</td>
                <td className="px-4 py-3 text-gray-600">Kubikasi (M3)</td>
              </tr>

              <tr className="divide-x divide-gray-200">
                <td className="px-4 py-3 text-gray-600">Density</td>
                <td className="px-4 py-3">
                  <InputCell form={form} name="density" step="0.01" placeholder="1.4" />
                </td>
                <td className="px-4 py-3">
                  <ReadOnlyCell value={1} />
                </td>
              </tr>

              <tr className="divide-x divide-gray-200">
                <td className="px-4 py-3 text-gray-600">Volume Loading</td>
                <td className="px-4 py-3">
                  <InputCell form={form} name="loading_volume_tons" step="0.01" placeholder="35" />
                </td>
                <td className="px-4 py-3">
                  <ReadOnlyCell value={computed.loading_volume_m3} />
                </td>
              </tr>

              <tr className="divide-x divide-gray-200">
                <td className="px-4 py-3 text-gray-600">Volume Unloading</td>
                <td className="px-4 py-3">
                  <InputCell
                    form={form}
                    name="unloading_volume_tons"
                    step="0.01"
                    placeholder="34"
                  />
                </td>
                <td className="px-4 py-3">
                  <ReadOnlyCell value={computed.unloading_volume_m3} />
                </td>
              </tr>

              <tr className="divide-x divide-gray-200">
                <td className="px-4 py-3 text-gray-600">Selisih Volume</td>
                <td className="px-4 py-3">
                  <ReadOnlyCell value={computed.volume_difference_tons} className="font-semibold" />
                </td>
                <td className="px-4 py-3">
                  <ReadOnlyCell value={computed.volume_difference_m3} className="font-semibold" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-end">
        <Button
          type="button"
          variant="primary"
          onClick={onSaveAction}
          disabled={!form.formState.isValid || isSaving}
          title={!form.formState.isValid ? "Lengkapi semua field untuk menyimpan" : undefined}
        >
          {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          {isSaving ? "Menyimpan..." : "Save"}
        </Button>
      </div>
    </div>
  );
}
