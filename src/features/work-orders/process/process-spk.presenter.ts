"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { saveDraft, clearDraft, readDraft } from "@/lib/local-draft";
import { processSpkApi } from "./process-spk.api";
import { useVolumeForm } from "./process-spk-impl/use-volume-form";
import type { VolumeFormReturn } from "./process-spk-impl/use-volume-form";
import { useAttachmentUpload } from "./process-spk-impl/use-attachment-upload";
import type { AttachmentUploadReturn } from "./process-spk-impl/use-attachment-upload";

type ProcessStep = "section_one" | "section_two" | "section_three" | "all_complete";

export type ProcessSpkPresenterReturn = {
  workOrder: WorkOrderDetail | null;
  isLoading: boolean;
  loadError: string | null;
  processStep: ProcessStep;
  isSectionOneExpanded: boolean;
  isSectionTwoExpanded: boolean;
  isSectionThreeExpanded: boolean;
  isSectionOneLocked: boolean;
  isSectionTwoLocked: boolean;
  isSectionThreeLocked: boolean;
  onToggleSectionOne: () => void;
  onToggleSectionTwo: () => void;
  onToggleSectionThree: () => void;
  onSectionOneChecked: () => void;
  volumeForm: VolumeFormReturn;
  handleSectionTwoSave: () => Promise<void>;
  attachmentUpload: AttachmentUploadReturn;
  isSimpanEnabled: boolean;
  isKirimEnabled: boolean;
  isSimpanLoading: boolean;
  isKirimLoading: boolean;
  handleFooterSimpan: () => Promise<void>;
  handleFooterKirim: () => Promise<void>;
  mode: "process" | "edit_done";
  userRole?: string | undefined;
};

export function useProcessSpkPresenter(workOrderId: string): ProcessSpkPresenterReturn {
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const userId = user?.id ?? "anonymous";

  const [workOrder, setWorkOrder] = useState<WorkOrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [processStep, setProcessStep] = useState<ProcessStep>("section_one");

  const [sectionOneExpanded, setSectionOneExpanded] = useState(true);
  const [sectionTwoExpanded, setSectionTwoExpanded] = useState(false);
  const [sectionThreeExpanded, setSectionThreeExpanded] = useState(false);

  const [isSimpanDone, setIsSimpanDone] = useState(false);
  const [isSimpanLoading, setIsSimpanLoading] = useState(false);
  const [isKirimLoading, setIsKirimLoading] = useState(false);

  const volumeForm = useVolumeForm(workOrderId, userId);
  const attachmentUpload = useAttachmentUpload(workOrderId);
  const { resetAttachments } = attachmentUpload;

  const sectionOneDraftKey = `terral:draft:work-orders:process:${workOrderId}:section1:${userId}`;
  const sectionTwoDraftKey = `terral:draft:work-orders:process:${workOrderId}:section2:${userId}`;

  useEffect(() => {
    async function fetchDetail(): Promise<void> {
      setIsLoading(true);
      setLoadError(null);
      const result = await processSpkApi.getDetail(workOrderId);
      if (result.ok) {
        setWorkOrder(result.data);

        if (result.data.status === "done") {
          setProcessStep("all_complete");
          setSectionOneExpanded(true);
          setSectionTwoExpanded(true);
          setSectionThreeExpanded(true);

          // Populate volume data if no draft exists
          const draftSectionTwo = readDraft(sectionTwoDraftKey);
          if (!draftSectionTwo && result.data.volume) {
            const vol = result.data.volume;
            const densityTons = vol.density || 0;
            const densityM3 =
              vol.loading_volume_tons && vol.loading_volume_m3
                ? Number(
                    (densityTons * (vol.loading_volume_m3 / vol.loading_volume_tons)).toFixed(2),
                  )
                : densityTons;

            volumeForm.form.reset({
              completion_date: vol.completion_date,
              volume_unit: vol.volume_unit as "ton" | "m3",
              density_tons: densityTons,
              density_m3: densityM3,
              loading_volume_tons: vol.loading_volume_tons,
              loading_volume_m3: vol.loading_volume_m3,
              unloading_volume_tons: vol.unloading_volume_tons,
              unloading_volume_m3: vol.unloading_volume_m3,
            });
          }

          if (result.data.attachments.length > 0) {
            resetAttachments(result.data.attachments);
          }
        } else {
          const draftSectionOne = readDraft(sectionOneDraftKey);
          const draftSectionTwo = readDraft(sectionTwoDraftKey);
          if (draftSectionTwo) {
            setProcessStep("section_three");
            setSectionOneExpanded(false);
            setSectionTwoExpanded(false);
            setSectionThreeExpanded(true);
          } else if (draftSectionOne) {
            setProcessStep("section_two");
            setSectionOneExpanded(false);
            setSectionTwoExpanded(true);
            setSectionThreeExpanded(false);
          }
        }
      } else {
        setLoadError(result.error.message);
        toast.error(result.error.message);
      }
      setIsLoading(false);
    }
    fetchDetail();
  }, [
    workOrderId,
    toast,
    sectionOneDraftKey,
    sectionTwoDraftKey,
    volumeForm.form,
    resetAttachments,
  ]);

  const mode = workOrder?.status === "done" ? "edit_done" : "process";

  // Derived from processStep & mode
  const isSectionOneLocked = false;
  const isSectionTwoLocked = mode === "process" && processStep === "section_one";
  const isSectionThreeLocked =
    mode === "process" && (processStep === "section_one" || processStep === "section_two");

  const onToggleSectionOne = useCallback(() => {
    setSectionOneExpanded((prev) => !prev);
  }, []);

  const onToggleSectionTwo = useCallback(() => {
    if (!isSectionTwoLocked) {
      setSectionTwoExpanded((prev) => !prev);
    }
  }, [isSectionTwoLocked]);

  const onToggleSectionThree = useCallback(() => {
    if (!isSectionThreeLocked) {
      setSectionThreeExpanded((prev) => !prev);
    }
  }, [isSectionThreeLocked]);

  const onSectionOneChecked = useCallback(() => {
    saveDraft(sectionOneDraftKey, { checked: true });
    setProcessStep("section_two");
    setSectionOneExpanded(false);
    setSectionTwoExpanded(true);
    toast.success("Section I telah diverifikasi");
  }, [toast, sectionOneDraftKey]);

  const handleSectionTwoSave = useCallback(async () => {
    const isSaved = await volumeForm.handleSave();
    if (isSaved) {
      setProcessStep("section_three");
      setSectionTwoExpanded(false);
      setSectionThreeExpanded(true);
      if (mode === "edit_done") {
        setIsSimpanDone(true);
      }
    }
  }, [volumeForm, mode]);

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
  }, [volumeForm.form, sectionTwoDraftKey, toast, mode]);

  const handleFooterKirim = useCallback(async () => {
    if (!workOrder) return;

    setIsKirimLoading(true);

    const formValues = volumeForm.form.getValues();

    if (
      formValues.density_tons === undefined ||
      Number.isNaN(formValues.density_tons) ||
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
              density: formValues.density_tons,
              loading_volume_tons: formValues.loading_volume_tons,
              unloading_volume_tons: formValues.unloading_volume_tons,
            },
          })
        : await processSpkApi.processSubmit(workOrderId, {
            volume: {
              completion_date: formValues.completion_date,
              volume_unit: formValues.volume_unit ?? "ton",
              density: formValues.density_tons,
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
    workOrder,
    isLoading,
    loadError,
    processStep,
    isSectionOneExpanded: sectionOneExpanded,
    isSectionTwoExpanded: sectionTwoExpanded,
    isSectionThreeExpanded: sectionThreeExpanded,
    isSectionOneLocked,
    isSectionTwoLocked,
    isSectionThreeLocked,
    onToggleSectionOne,
    onToggleSectionTwo,
    onToggleSectionThree,
    onSectionOneChecked,
    volumeForm,
    handleSectionTwoSave,
    attachmentUpload,
    isSimpanEnabled,
    isKirimEnabled,
    isSimpanLoading,
    isKirimLoading,
    handleFooterSimpan,
    handleFooterKirim,
    mode,
    userRole: user?.role,
  };
}
