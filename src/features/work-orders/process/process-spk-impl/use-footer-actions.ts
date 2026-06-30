import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { saveDraft, clearDraft } from "@/lib/local-draft";
import { processSpkApi } from "../process-spk.api";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";
import type { VolumeFormReturn } from "./use-volume-form";
import type { AttachmentUploadReturn } from "./use-attachment-upload";
import type { ProcessStep } from "../process-spk.presenter";

export type UseFooterActionsProps = {
  mode: "process" | "edit_done";
  workOrder: WorkOrderDetail | null;
  workOrderId: string;
  processStep: ProcessStep;
  setProcessStep: (step: ProcessStep) => void;
  volumeForm: VolumeFormReturn;
  attachmentUpload: AttachmentUploadReturn;
  sectionOneDraftKey: string;
  sectionTwoDraftKey: string;
};

export type FooterActionsReturn = {
  isSimpanDone: boolean;
  setIsSimpanDone: (val: boolean) => void;
  isSimpanEnabled: boolean;
  isKirimEnabled: boolean;
  isSimpanLoading: boolean;
  isKirimLoading: boolean;
  handleFooterSimpan: () => Promise<void>;
  handleFooterKirim: () => Promise<void>;
};

export function useFooterActions({
  mode,
  workOrder,
  workOrderId,
  processStep,
  setProcessStep,
  volumeForm,
  attachmentUpload,
  sectionOneDraftKey,
  sectionTwoDraftKey,
}: UseFooterActionsProps): FooterActionsReturn {
  const router = useRouter();
  const { toast } = useToast();

  const [isSimpanDone, setIsSimpanDone] = useState(false);
  const [isSimpanLoading, setIsSimpanLoading] = useState(false);
  const [isKirimLoading, setIsKirimLoading] = useState(false);

  const isSimpanEnabled =
    mode === "edit_done"
      ? (volumeForm.form.formState.isDirty || attachmentUpload.isDirty) &&
        !isSimpanLoading &&
        !isSimpanDone
      : (processStep === "section_three" || processStep === "all_complete") &&
        attachmentUpload.allMandatoryUploaded &&
        !isSimpanDone &&
        !isSimpanLoading;

  const isKirimEnabled = isSimpanDone && !isKirimLoading;

  const handleFooterSimpan = useCallback(async () => {
    const isValid = await volumeForm.form.trigger();
    if (!isValid) {
      toast.error("Lengkapi data volume sebelum menyimpan");
      return;
    }

    setIsSimpanLoading(true);
    try {
      saveDraft(sectionTwoDraftKey, volumeForm.form.getValues());
      setIsSimpanDone(true);
      if (mode === "process") {
        setProcessStep("all_complete");
      }
      toast.success(
        mode === "edit_done" ? "Perubahan SPK berhasil disimpan" : "Lampiran SPK berhasil disimpan",
      );
    } finally {
      setIsSimpanLoading(false);
    }
  }, [volumeForm.form, sectionTwoDraftKey, toast, mode, setProcessStep]);

  const handleFooterKirim = useCallback(async () => {
    if (!workOrder) return;

    setIsKirimLoading(true);

    const formValues = volumeForm.form.getValues();

    if (
      formValues.density_tons === undefined ||
      Number.isNaN(formValues.density_tons) ||
      formValues.density_m3 === undefined ||
      Number.isNaN(formValues.density_m3) ||
      formValues.loading_volume_tons === undefined ||
      formValues.unloading_volume_tons === undefined
    ) {
      toast.error("Data volume tidak lengkap");
      setIsKirimLoading(false);
      return;
    }

    const result =
      mode === "edit_done"
        ? await processSpkApi.editSubmit(workOrderId, {
            volume: {
              completion_date: formValues.completion_date,
              volume_unit: formValues.volume_unit ?? "ton",
              density:
                formValues.density_m3 > 0
                  ? formValues.density_tons / formValues.density_m3
                  : formValues.density_tons,
              loading_volume_tons: formValues.loading_volume_tons,
              unloading_volume_tons: formValues.unloading_volume_tons,
            },
          })
        : await processSpkApi.processSubmit(workOrderId, {
            volume: {
              completion_date: formValues.completion_date,
              volume_unit: formValues.volume_unit ?? "ton",
              density:
                formValues.density_m3 > 0
                  ? formValues.density_tons / formValues.density_m3
                  : formValues.density_tons,
              loading_volume_tons: formValues.loading_volume_tons,
              unloading_volume_tons: formValues.unloading_volume_tons,
            },
          });

    if (result.ok) {
      clearDraft(sectionOneDraftKey);
      clearDraft(sectionTwoDraftKey);
      toast.success(
        mode === "edit_done" ? "Perubahan SPK berhasil dikirim" : "SPK berhasil diproses",
      );
      router.push("/work-orders/done");
    } else {
      toast.error(result.error.message);
      setIsKirimLoading(false);
    }
  }, [
    workOrder,
    workOrderId,
    volumeForm.form,
    sectionOneDraftKey,
    sectionTwoDraftKey,
    toast,
    router,
    mode,
  ]);

  return {
    isSimpanDone,
    setIsSimpanDone,
    isSimpanEnabled,
    isKirimEnabled,
    isSimpanLoading,
    isKirimLoading,
    handleFooterSimpan,
    handleFooterKirim,
  };
}
