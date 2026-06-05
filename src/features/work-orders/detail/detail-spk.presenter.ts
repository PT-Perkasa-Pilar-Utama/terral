"use client";

import { useState, useEffect, useCallback } from "react";
import { detailSpkApi } from "./detail-spk.api";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";

export type DetailSpkPresenterReturn = {
  workOrder: WorkOrderDetail | null;
  isLoading: boolean;
  loadError: string | null;
  isSectionOneExpanded: boolean;
  isSectionTwoExpanded: boolean;
  isSectionThreeExpanded: boolean;
  onToggleSectionOne: () => void;
  onToggleSectionTwo: () => void;
  onToggleSectionThree: () => void;
};

export function useDetailSpkPresenter(workOrderId: string): DetailSpkPresenterReturn {
  const [workOrder, setWorkOrder] = useState<WorkOrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isSectionOneExpanded, setIsSectionOneExpanded] = useState(true);
  const [isSectionTwoExpanded, setIsSectionTwoExpanded] = useState(false);
  const [isSectionThreeExpanded, setIsSectionThreeExpanded] = useState(false);

  const fetchDetail = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    const result = await detailSpkApi.getDetail(workOrderId);
    if (result.ok) {
      setWorkOrder(result.data);
      if (result.data.status === "done") {
        setIsSectionOneExpanded(true);
        setIsSectionTwoExpanded(true);
        setIsSectionThreeExpanded(true);
      } else {
        setIsSectionOneExpanded(true);
        setIsSectionTwoExpanded(false);
        setIsSectionThreeExpanded(false);
      }
    } else {
      setLoadError(result.error.message || "Gagal memuat detail SPK");
    }
    setIsLoading(false);
  }, [workOrderId]);

  useEffect(() => {
    if (workOrderId) {
      void fetchDetail();
    }
  }, [workOrderId, fetchDetail]);

  const onToggleSectionOne = useCallback(() => {
    setIsSectionOneExpanded((prev) => !prev);
  }, []);

  const onToggleSectionTwo = useCallback(() => {
    setIsSectionTwoExpanded((prev) => !prev);
  }, []);

  const onToggleSectionThree = useCallback(() => {
    setIsSectionThreeExpanded((prev) => !prev);
  }, []);

  return {
    workOrder,
    isLoading,
    loadError,
    isSectionOneExpanded,
    isSectionTwoExpanded,
    isSectionThreeExpanded,
    onToggleSectionOne,
    onToggleSectionTwo,
    onToggleSectionThree,
  };
}
