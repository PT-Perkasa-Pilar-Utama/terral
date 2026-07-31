"use client";

import { useState } from "react";
import type { JSX } from "react";
import type { UseFormReturn } from "react-hook-form";
import { Save, Loader2 } from "lucide-react";
import Button from "@/components/button";
import { Input } from "@/components/input";
import { formatDisplayDateIndo } from "@/lib/utils";
import type { VolumeFormValues, ComputedVolumes } from "./use-volume-form";
import { ReadOnlyCell, RowActionToggle, SpacerRow, VolumeRow } from "./volume-form-components";

export type SectionTwoVolumeFormProps = {
  form: UseFormReturn<VolumeFormValues>;
  computed: ComputedVolumes;
  isSaving: boolean;
  isSaved?: boolean;
  isEditDoneMode?: boolean;
  onSaveAction: () => Promise<void>;
  onFieldChangeAction: (name: keyof VolumeFormValues, value: number) => void;
};

export function SectionTwoVolumeForm({
  form,
  computed,
  isSaving,
  isSaved,
  isEditDoneMode = false,
  onSaveAction,
  onFieldChangeAction,
}: SectionTwoVolumeFormProps): JSX.Element {
  const [unlockedRows, setUnlockedRows] = useState<Set<string>>(new Set());

  const toggleRow = (rowId: string) => {
    setUnlockedRows((prev) => {
      if (prev.has(rowId)) {
        return new Set();
      } else {
        return new Set([rowId]);
      }
    });
  };

  const isRowUnlocked = (rowId: string) => !isEditDoneMode || unlockedRows.has(rowId);

  return (
    <div className="pt-4 space-y-6">
      <div className="overflow-x-auto">
        <div className="border-y border-gray-200 overflow-hidden min-w-175">
          <table className="w-full min-w-175 text-xs md:text-sm text-left table-fixed">
            <tbody className="divide-y divide-gray-200">
              <tr className="divide-x divide-gray-200">
                <td className="px-6 py-3 text-gray-600 w-[30%]">Tanggal Selesai</td>
                <td className="px-6 py-3 w-[30%]">
                  {isRowUnlocked("completion_date") ? (
                    <Input
                      type="date"
                      className="border-0! p-0! ring-0! shadow-none! focus:ring-0! w-full text-gray-900 bg-transparent"
                      error={form.formState.errors.completion_date?.message}
                      {...form.register("completion_date")}
                    />
                  ) : (
                    <ReadOnlyCell
                      value={
                        form.getValues("completion_date")
                          ? formatDisplayDateIndo(form.getValues("completion_date"))
                          : "-"
                      }
                    />
                  )}
                </td>
                <td className="p-0 align-top w-[33%] bg-white">
                  <div className="flex items-center w-full h-full">
                    <div className="flex-1"></div>
                    {isEditDoneMode && (
                      <RowActionToggle
                        isUnlocked={unlockedRows.has("completion_date")}
                        onClick={() => toggleRow("completion_date")}
                      />
                    )}
                  </div>
                </td>
              </tr>

              <SpacerRow />

              <tr className="divide-x divide-gray-200">
                <td className="px-6 py-3 text-gray-600 w-[33%]">Unit Satuan Angkut</td>
                <td className="px-6 py-3 text-gray-600 w-[33%]">Tonase (Ton)</td>
                <td className="px-6 py-3 text-gray-600 w-[33%]">Kubikasi (M3)</td>
              </tr>

              <SpacerRow />

              <VolumeRow
                label="Density"
                baseName="density"
                placeholder="Masukkan density"
                form={form}
                isUnlocked={isRowUnlocked("density")}
                isEditDoneMode={isEditDoneMode}
                onAutoFill={onFieldChangeAction}
                onToggle={() => toggleRow("density")}
              />

              <SpacerRow />

              <VolumeRow
                label="Volume Loading"
                baseName="loading_volume"
                placeholder="Masukkan volume"
                form={form}
                isUnlocked={isRowUnlocked("loading_volume")}
                isEditDoneMode={isEditDoneMode}
                onAutoFill={onFieldChangeAction}
                onToggle={() => toggleRow("loading_volume")}
              />

              <SpacerRow />

              <VolumeRow
                label="Volume Unloading"
                baseName="unloading_volume"
                placeholder="Masukkan volume"
                form={form}
                isUnlocked={isRowUnlocked("unloading_volume")}
                isEditDoneMode={isEditDoneMode}
                onAutoFill={onFieldChangeAction}
                onToggle={() => toggleRow("unloading_volume")}
              />

              <SpacerRow />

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

      {(!isSaved || form.formState.isDirty || unlockedRows.size > 0) && (
        <div className="flex justify-end pr-4">
          <Button
            type="button"
            variant="primary"
            onClick={onSaveAction}
            disabled={
              !form.formState.isValid || isSaving || (!form.formState.isDirty && isEditDoneMode)
            }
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
