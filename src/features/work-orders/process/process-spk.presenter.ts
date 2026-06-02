"use client";

import { useState, useEffect, useCallback } from "react";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { processSpkApi } from "./process-spk.api";
import { useVolumeForm } from "./process-spk-impl/use-volume-form";
import type { VolumeFormReturn } from "./process-spk-impl/use-volume-form";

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
  handleSectionTwoSave: () => void;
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

  useEffect(() => {
    async function fetchDetail() {
      setIsLoading(true);
      setLoadError(null);
      const result = await processSpkApi.getDetail(workOrderId);
      if (result.ok) {
        setWorkOrder(result.data);
      } else {
        setLoadError(result.error.message);
        toast.error(result.error.message);
      }
      setIsLoading(false);
    }
    fetchDetail();
  }, [workOrderId, toast]);

  // Derived from processStep — avoids prop-drilling lock booleans from parent
  const isSectionOneLocked = false;
  const isSectionTwoLocked = processStep === "section_one";
  const isSectionThreeLocked = processStep === "section_one" || processStep === "section_two";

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
    setProcessStep("section_two");
    setSectionOneExpanded(false);
    setSectionTwoExpanded(true);
    toast.success("Section I telah diverifikasi");
  }, [toast]);

  const handleSectionTwoSave = useCallback(() => {
    volumeForm.handleSave();
    if (volumeForm.form.formState.isValid) {
      setProcessStep("section_three");
      setSectionTwoExpanded(false);
      setSectionThreeExpanded(true);
    }
  }, [volumeForm]);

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
  };
}
