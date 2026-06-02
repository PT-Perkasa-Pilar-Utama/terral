"use client";

import { useState, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import type { UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { processWorkOrderRequestSchema } from "@/modules/work-orders/process/process.schema";
import { saveDraft, readDraft } from "@/lib/local-draft";
import { useToast } from "@/hooks/use-toast";

const DECIMAL_PRECISION = 2;

// FE needs stricter validation than the BE schema (min constraints + error messages)
export const volumeFormSchema = processWorkOrderRequestSchema.shape.volume.extend({
  completion_date: z.string().min(1, "Tanggal Selesai wajib diisi"),
  density: z.number().positive("Density harus lebih dari 0"),
  loading_volume_tons: z.number().nonnegative("Volume Loading harus >= 0"),
  unloading_volume_tons: z.number().nonnegative("Volume Unloading harus >= 0"),
});

export type VolumeFormValues = z.infer<typeof volumeFormSchema>;

type ComputedVolumes = {
  loading_volume_m3: number;
  unloading_volume_m3: number;
  volume_difference_tons: number;
  volume_difference_m3: number;
};

export type VolumeFormReturn = {
  form: UseFormReturn<VolumeFormValues>;
  computed: ComputedVolumes;
  isSaving: boolean;
  handleSave: () => void;
  isSaved: boolean;
};

function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

function computeDerivedVolumes(
  density: number,
  loadingTons: number,
  unloadingTons: number,
): ComputedVolumes {
  // Prevent divide-by-zero when density is invalid
  const safeDensity = density > 0 ? density : 1;
  const loadingM3 = roundTo(loadingTons / safeDensity, DECIMAL_PRECISION);
  const unloadingM3 = roundTo(unloadingTons / safeDensity, DECIMAL_PRECISION);
  const diffTons = roundTo(loadingTons - unloadingTons, DECIMAL_PRECISION);
  const diffM3 = roundTo((loadingTons - unloadingTons) / safeDensity, DECIMAL_PRECISION);

  return {
    loading_volume_m3: loadingM3,
    unloading_volume_m3: unloadingM3,
    volume_difference_tons: diffTons,
    volume_difference_m3: diffM3,
  };
}

export function useVolumeForm(workOrderId: string, userId: string): VolumeFormReturn {
  const { toast } = useToast();
  const draftKey = `terral:draft:work-orders:process:${workOrderId}:section2:${userId}`;

  const defaultValues: VolumeFormValues = {
    completion_date: "",
    volume_unit: "ton",
    density: 1.4,
    loading_volume_tons: 0,
    unloading_volume_tons: 0,
  };

  const form = useForm<VolumeFormValues>({
    resolver: zodResolver(volumeFormSchema),
    defaultValues: readDraft<VolumeFormValues>(draftKey) ?? defaultValues,
    mode: "onChange",
  });

  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const density = form.watch("density") || 1;
  const loadingTons = form.watch("loading_volume_tons") || 0;
  const unloadingTons = form.watch("unloading_volume_tons") || 0;

  const computed = computeDerivedVolumes(density, loadingTons, unloadingTons);

  // Invalidate saved badge when user edits form after saving
  useEffect(() => {
    const subscription = form.watch(() => {
      if (isSaved) setIsSaved(false);
    });
    return () => subscription.unsubscribe();
  }, [form, isSaved]);

  const handleSave = useCallback(() => {
    const isValid = form.formState.isValid;
    if (!isValid) {
      form.trigger();
      toast.error("Lengkapi semua field sebelum menyimpan");
      return;
    }

    setIsSaving(true);
    try {
      saveDraft(draftKey, form.getValues());
      setIsSaved(true);
      toast.success("Data volume berhasil disimpan");
    } finally {
      setIsSaving(false);
    }
  }, [form, draftKey, toast]);

  return {
    form,
    computed,
    isSaving,
    handleSave,
    isSaved,
  };
}
