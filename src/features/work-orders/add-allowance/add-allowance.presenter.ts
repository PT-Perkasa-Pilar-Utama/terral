"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";
import { getWorkOrderForAllowance, submitAdditionalAllowance } from "./add-allowance.api";
import { readDraft, saveDraft, clearDraft, draftKey } from "@/lib/local-draft";

type AddAllowanceDraft = {
  additionalAmount: string;
};

export type UseAddAllowancePresenterResult = {
  spkData: WorkOrderDetail | null;
  isLoading: boolean;
  formattedAdditionalAmount: string;
  orderTypeLabel: string;
  vehicleTypeLabel: string;
  handleAmountChange: (val: string) => void;
  handleSimpan: () => void;
  handleKirim: () => Promise<void>;
  handleBack: () => void;
  isSimpanActive: boolean;
  isKirimActive: boolean;
  isSubmitting: boolean;
  isPrimaryAllowanceRedeemed: boolean;
  hasTravelAllowance: boolean;
  formattedTravelAllowanceAmount: string;
};

export function useAddAllowancePresenter(spkId: string): UseAddAllowancePresenterResult {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useAuth();

  const [isLoading, setIsLoading] = useState(true);
  const [spkData, setSpkData] = useState<WorkOrderDetail | null>(null);

  const [additionalAmount, setAdditionalAmount] = useState<string>("");
  const [isSavedLocally, setIsSavedLocally] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const draftKeyValue = useMemo(() => {
    if (!user) return null;
    return draftKey({ feature: "add-allowance", scope: spkId, userId: user.id });
  }, [spkId, user]);

  const fetchDetail = useCallback(async () => {
    setIsLoading(true);
    const result = await getWorkOrderForAllowance(spkId);
    if (result.ok) {
      setSpkData(result.data);
    } else {
      toast.error("Gagal memuat detail SPK");
      router.push("/work-orders/ongoing");
    }
    setIsLoading(false);
  }, [spkId, router, toast]);

  useEffect(() => {
    void fetchDetail();
  }, [fetchDetail]);

  useEffect(() => {
    if (!draftKeyValue) return;
    const draft = readDraft<AddAllowanceDraft>(draftKeyValue);
    if (draft) {
      setAdditionalAmount(draft.additionalAmount);
      setIsSavedLocally(true);
    }
  }, [draftKeyValue]);

  const handleAmountChange = (val: string) => {
    const numericVal = val.replace(/\D/g, "");
    setAdditionalAmount(numericVal);
    if (isSavedLocally) setIsSavedLocally(false);
  };

  const handleBack = () => {
    router.push("/work-orders/ongoing");
  };

  const handleSimpan = () => {
    if (!additionalAmount || Number(additionalAmount) <= 0) return;
    if (draftKeyValue) {
      saveDraft<AddAllowanceDraft>(draftKeyValue, { additionalAmount });
    }
    setIsSavedLocally(true);
    toast.success("Uang Jalan Tambahan berhasil disimpan");
  };

  const handleKirim = async () => {
    if (!additionalAmount || Number(additionalAmount) <= 0) return;

    setIsSubmitting(true);
    const result = await submitAdditionalAllowance(spkId, Number(additionalAmount));

    if (result.ok) {
      if (draftKeyValue) clearDraft(draftKeyValue);
      toast.success("Uang Jalan Tambahan berhasil dikirim");
      router.push("/work-orders/ongoing");
    } else {
      toast.error(result.error?.message || "Gagal mengirim Uang Jalan Tambahan");
      setIsSubmitting(false);
    }
  };

  const hasValidAmount = additionalAmount.length > 0 && Number(additionalAmount) > 0;
  const isSimpanActive = hasValidAmount && !isSavedLocally && !isSubmitting;
  const isKirimActive = isSavedLocally && !isSubmitting;

  const isPrimaryAllowanceRedeemed = spkData?.primary_voucher?.status === "redeemed";

  const formattedAdditionalAmount = additionalAmount
    ? parseInt(additionalAmount, 10).toLocaleString("id-ID")
    : "";

  const orderTypeLabel =
    spkData?.order_type === "trucking_material" ? "Trucking & Material" : "Trucking Only";
  const vehicleTypeLabel = spkData?.vehicle_type === "internal" ? "Internal" : "External";

  const hasTravelAllowance = spkData?.has_travel_allowance ?? false;
  const formattedTravelAllowanceAmount = spkData
    ? spkData.travel_allowance_amount.toLocaleString("id-ID")
    : "";

  return {
    spkData,
    isLoading,
    formattedAdditionalAmount,
    orderTypeLabel,
    vehicleTypeLabel,
    handleAmountChange,
    handleSimpan,
    handleKirim,
    handleBack,
    isSimpanActive,
    isKirimActive,
    isSubmitting,
    isPrimaryAllowanceRedeemed,
    hasTravelAllowance,
    formattedTravelAllowanceAmount,
  };
}
