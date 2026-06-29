"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import type { UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { saveDraft, readDraft } from "@/lib/local-draft";
import { useToast } from "@/hooks/use-toast";

const DECIMAL_PRECISION = 2;

const numberFieldSchema = (name: string) =>
  z
    .union([z.number({ error: `${name} wajib diisi` }), z.undefined()])
    .refine((val) => val !== undefined, { message: `${name} wajib diisi` })
    .refine((val) => val === undefined || val > 0, {
      message: `${name} harus lebih dari 0`,
    });

export const volumeFormSchema = z.object({
  completion_date: z.string().min(1, "Tanggal Selesai wajib diisi"),
  volume_unit: z.enum(["ton", "m3"]),
  density_tons: numberFieldSchema("Density Tonase"),
  density_m3: numberFieldSchema("Density Kubikasi"),
  loading_volume_tons: numberFieldSchema("Volume Loading (Ton)"),
  loading_volume_m3: numberFieldSchema("Volume Loading (M3)"),
  unloading_volume_tons: numberFieldSchema("Volume Unloading (Ton)"),
  unloading_volume_m3: numberFieldSchema("Volume Unloading (M3)"),
});

export type VolumeFormValues = z.input<typeof volumeFormSchema>;

export type ComputedVolumes = {
  volume_difference_tons: number;
  volume_difference_m3: number;
};

export type VolumeFormReturn = {
  form: UseFormReturn<VolumeFormValues>;
  computed: ComputedVolumes;
  isSaving: boolean;
  handleSave: () => Promise<boolean>;
  isSaved: boolean;
  handleFieldChange: (name: keyof VolumeFormValues, value: number) => void;
};

function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export function useVolumeForm(workOrderId: string, userId: string): VolumeFormReturn {
  const { toast } = useToast();
  const sectionTwoDraftKey = `terral:draft:work-orders:process:${workOrderId}:section2:${userId}`;

  // Prevents recursive setValue calls during auto-conversion
  const isAutoFilling = useRef(false);

  // Tracks which unit the user last edited per volume pair,
  // so density changes recalculate the correct side
  const lastEditSource = useRef({
    loading: "tons" as "tons" | "m3",
    unloading: "tons" as "tons" | "m3",
  });

  const defaultValues = {
    completion_date: "",
    volume_unit: "ton" as const,
    density_tons: undefined,
    density_m3: undefined,
    loading_volume_tons: undefined,
    loading_volume_m3: undefined,
    unloading_volume_tons: undefined,
    unloading_volume_m3: undefined,
  };

  const form = useForm<VolumeFormValues>({
    resolver: zodResolver(volumeFormSchema),
    defaultValues: readDraft<VolumeFormValues>(sectionTwoDraftKey) ?? defaultValues,
    mode: "onChange",
  });

  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const loadingTons = form.watch("loading_volume_tons") || 0;
  const loadingM3 = form.watch("loading_volume_m3") || 0;
  const unloadingTons = form.watch("unloading_volume_tons") || 0;
  const unloadingM3 = form.watch("unloading_volume_m3") || 0;

  const computed: ComputedVolumes = {
    volume_difference_tons: roundTo(unloadingTons - loadingTons, DECIMAL_PRECISION),
    volume_difference_m3: roundTo(unloadingM3 - loadingM3, DECIMAL_PRECISION),
  };

  useEffect(() => {
    const subscription = form.watch(() => {
      if (isSaved) setIsSaved(false);
    });
    return () => subscription.unsubscribe();
  }, [form, isSaved]);

  const handleFieldChange = useCallback(
    (name: keyof VolumeFormValues, value: number) => {
      if (isAutoFilling.current) return;
      isAutoFilling.current = true;

      if (isNaN(value)) {
        if (name === "loading_volume_tons" || name === "loading_volume_m3") {
          form.setValue("loading_volume_tons", undefined, { shouldValidate: true });
          form.setValue("loading_volume_m3", undefined, { shouldValidate: true });
        } else if (name === "unloading_volume_tons" || name === "unloading_volume_m3") {
          form.setValue("unloading_volume_tons", undefined, { shouldValidate: true });
          form.setValue("unloading_volume_m3", undefined, { shouldValidate: true });
        }
        isAutoFilling.current = false;
        return;
      }

      const densityTons = name === "density_tons" ? value : form.getValues("density_tons") || 1;
      const densityM3 = name === "density_m3" ? value : form.getValues("density_m3") || 1;
      const safeRatio = densityTons > 0 ? densityM3 / densityTons : 1;

      switch (name) {
        case "loading_volume_tons": {
          lastEditSource.current.loading = "tons";
          form.setValue("loading_volume_m3", roundTo(value * safeRatio, DECIMAL_PRECISION), {
            shouldValidate: true,
          });
          break;
        }
        case "loading_volume_m3": {
          lastEditSource.current.loading = "m3";
          const tons = safeRatio > 0 ? value / safeRatio : 0;
          form.setValue("loading_volume_tons", roundTo(tons, DECIMAL_PRECISION), {
            shouldValidate: true,
          });
          break;
        }
        case "unloading_volume_tons": {
          lastEditSource.current.unloading = "tons";
          form.setValue("unloading_volume_m3", roundTo(value * safeRatio, DECIMAL_PRECISION), {
            shouldValidate: true,
          });
          break;
        }
        case "unloading_volume_m3": {
          lastEditSource.current.unloading = "m3";
          const tons = safeRatio > 0 ? value / safeRatio : 0;
          form.setValue("unloading_volume_tons", roundTo(tons, DECIMAL_PRECISION), {
            shouldValidate: true,
          });
          break;
        }
        case "density_tons": {
          // Recalculate paired values using the last-edited source as truth
          const lt = form.getValues("loading_volume_tons") || 0;
          const lm = form.getValues("loading_volume_m3") || 0;
          const ut = form.getValues("unloading_volume_tons") || 0;
          const um = form.getValues("unloading_volume_m3") || 0;
          const currentDensityM3 = form.getValues("density_m3") || 1;
          const newRatio = value > 0 ? currentDensityM3 / value : 1;

          if (lastEditSource.current.loading === "tons" && lt > 0) {
            form.setValue("loading_volume_m3", roundTo(lt * newRatio, DECIMAL_PRECISION), {
              shouldValidate: true,
            });
          } else if (lm > 0) {
            form.setValue("loading_volume_tons", roundTo(lm / newRatio, DECIMAL_PRECISION), {
              shouldValidate: true,
            });
          }

          if (lastEditSource.current.unloading === "tons" && ut > 0) {
            form.setValue("unloading_volume_m3", roundTo(ut * newRatio, DECIMAL_PRECISION), {
              shouldValidate: true,
            });
          } else if (um > 0) {
            form.setValue("unloading_volume_tons", roundTo(um / newRatio, DECIMAL_PRECISION), {
              shouldValidate: true,
            });
          }
          break;
        }
        case "density_m3": {
          // Recalculate paired values using the last-edited source as truth
          const lt = form.getValues("loading_volume_tons") || 0;
          const lm = form.getValues("loading_volume_m3") || 0;
          const ut = form.getValues("unloading_volume_tons") || 0;
          const um = form.getValues("unloading_volume_m3") || 0;
          const currentDensityTons = form.getValues("density_tons") || 1;
          const newRatio = currentDensityTons > 0 ? value / currentDensityTons : 1;

          if (lastEditSource.current.loading === "tons" && lt > 0) {
            form.setValue("loading_volume_m3", roundTo(lt * newRatio, DECIMAL_PRECISION), {
              shouldValidate: true,
            });
          } else if (lm > 0) {
            form.setValue("loading_volume_tons", roundTo(lm / newRatio, DECIMAL_PRECISION), {
              shouldValidate: true,
            });
          }

          if (lastEditSource.current.unloading === "tons" && ut > 0) {
            form.setValue("unloading_volume_m3", roundTo(ut * newRatio, DECIMAL_PRECISION), {
              shouldValidate: true,
            });
          } else if (um > 0) {
            form.setValue("unloading_volume_tons", roundTo(um / newRatio, DECIMAL_PRECISION), {
              shouldValidate: true,
            });
          }
          break;
        }
      }

      isAutoFilling.current = false;
    },
    [form],
  );

  const handleSave = useCallback(async (): Promise<boolean> => {
    const isValid = await form.trigger();
    if (!isValid) {
      toast.error("Lengkapi semua field sebelum menyimpan");
      return false;
    }

    setIsSaving(true);
    try {
      saveDraft(sectionTwoDraftKey, form.getValues());
      setIsSaved(true);
      toast.success("Data volume berhasil disimpan");
      return true;
    } finally {
      setIsSaving(false);
    }
  }, [form, sectionTwoDraftKey, toast]);

  return {
    form,
    computed,
    isSaving,
    handleSave,
    isSaved,
    handleFieldChange,
  };
}
