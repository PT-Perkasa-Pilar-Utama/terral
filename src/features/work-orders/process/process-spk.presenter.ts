"use client";

import { useState, useEffect, useCallback } from "react";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { saveDraft, readDraft } from "@/lib/local-draft";
import { processSpkApi } from "./process-spk.api";
import { useVolumeForm } from "./process-spk-impl/use-volume-form";
import type { VolumeFormReturn } from "./process-spk-impl/use-volume-form";
import { useAttachmentUpload } from "./process-spk-impl/use-attachment-upload";
import type { AttachmentUploadReturn } from "./process-spk-impl/use-attachment-upload";

import { useFooterActions } from "./process-spk-impl/use-footer-actions";

export type ProcessStep = "section_one" | "section_two" | "section_three" | "all_complete";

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

  const userId = user?.id ?? "anonymous";

  const [workOrder, setWorkOrder] = useState<WorkOrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [processStep, setProcessStep] = useState<ProcessStep>("section_one");

  const [sectionOneExpanded, setSectionOneExpanded] = useState(true);
  const [sectionTwoExpanded, setSectionTwoExpanded] = useState(false);
  const [sectionThreeExpanded, setSectionThreeExpanded] = useState(false);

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
            let ratio = 1;
            if (vol.loading_volume_tons && vol.loading_volume_m3) {
              ratio = vol.loading_volume_m3 / vol.loading_volume_tons;
            } else if (vol.density > 0) {
              ratio = 1 / vol.density;
            }

            let densityTons = 1;
            let densityM3 = 1;
            if (ratio > 1) {
              densityTons = 1;
              densityM3 = Number(ratio.toFixed(3));
            } else {
              densityTons = ratio > 0 ? Number((1 / ratio).toFixed(3)) : 1;
              densityM3 = 1;
            }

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

  const {
    setIsSimpanDone,
    isSimpanEnabled,
    isKirimEnabled,
    isSimpanLoading,
    isKirimLoading,
    handleFooterSimpan,
    handleFooterKirim,
  } = useFooterActions({
    mode,
    workOrder,
    workOrderId,
    processStep,
    setProcessStep,
    volumeForm,
    attachmentUpload,
    sectionOneDraftKey,
    sectionTwoDraftKey,
  });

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
  }, [volumeForm, mode, setIsSimpanDone]);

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
