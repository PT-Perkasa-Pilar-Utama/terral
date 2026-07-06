"use client";

import type { JSX } from "react";
import type { UseFormReturn } from "react-hook-form";
import { Save, PencilLine } from "lucide-react";
import { Input } from "@/components/input";
import type { VolumeFormValues } from "./use-volume-form";

export function ReadOnlyCell({
  value,
  className = "",
}: {
  value: number | string;
  className?: string;
}): JSX.Element {
  return <span className={`text-gray-900 tabular-nums ${className}`}>{value}</span>;
}

export function InputCell({
  form,
  name,
  placeholder,
  isUnlocked,
  onAutoFill,
}: {
  form: UseFormReturn<VolumeFormValues>;
  name: keyof VolumeFormValues;
  placeholder?: string;
  isUnlocked?: boolean;
  onAutoFill?: (name: keyof VolumeFormValues, value: number) => void;
}): JSX.Element {
  const error = form.formState.errors[name];
  const registration = form.register(name, { valueAsNumber: true });

  if (isUnlocked === false) {
    const val = form.getValues(name);
    return <ReadOnlyCell value={val !== undefined && val !== null ? Number(val) : "-"} />;
  }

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
          onAutoFill(name, val);
        }
      }}
    />
  );
}

export function RowActionToggle({
  isUnlocked,
  onClick,
}: {
  isUnlocked: boolean;
  onClick: () => void;
}): JSX.Element {
  return (
    <div
      className={`px-4 py-2 h-full flex items-center border-l ${
        isUnlocked ? "border-gray-200" : "border-transparent"
      }`}
    >
      <button
        type="button"
        onClick={onClick}
        className={`flex items-center justify-center rounded-md transition-colors w-8 h-8 ml-auto ${
          isUnlocked ? "text-blue-600 hover:text-blue-700" : "text-gray-400 hover:text-blue-600"
        }`}
        title={isUnlocked ? "Tutup" : "Edit"}
      >
        {isUnlocked ? <Save size={14} /> : <PencilLine size={14} />}
      </button>
    </div>
  );
}

export function SpacerRow(): JSX.Element {
  return (
    <tr className="h-2 bg-gray-50 border-y border-gray-200">
      <td colSpan={3}></td>
    </tr>
  );
}

export function VolumeRow({
  label,
  baseName,
  placeholder,
  form,
  isUnlocked,
  isEditDoneMode,
  onAutoFill,
  onToggle,
}: {
  label: string;
  baseName: "density" | "loading_volume" | "unloading_volume";
  placeholder: string;
  form: UseFormReturn<VolumeFormValues>;
  isUnlocked: boolean;
  isEditDoneMode: boolean;
  onAutoFill: (name: keyof VolumeFormValues, value: number) => void;
  onToggle: () => void;
}): JSX.Element {
  return (
    <tr className="divide-x divide-gray-200">
      <td className="px-6 py-3 text-gray-600">{label}</td>
      <td className="px-6 py-3">
        <InputCell
          form={form}
          name={`${baseName}_tons` as keyof VolumeFormValues}
          placeholder={placeholder}
          isUnlocked={isUnlocked}
          onAutoFill={onAutoFill}
        />
      </td>
      <td className="p-0 align-top">
        <div className="flex items-center w-full h-full">
          <div className="flex-1 px-6 py-3">
            <InputCell
              form={form}
              name={`${baseName}_m3` as keyof VolumeFormValues}
              placeholder={placeholder}
              isUnlocked={isUnlocked}
              onAutoFill={onAutoFill}
            />
          </div>
          {isEditDoneMode && <RowActionToggle isUnlocked={isUnlocked} onClick={onToggle} />}
        </div>
      </td>
    </tr>
  );
}
