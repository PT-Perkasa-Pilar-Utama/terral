"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import type { UseFormReturn, DefaultValues } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { saveDraft, readDraft, clearDraft } from "@/lib/local-draft";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { createWorkOrderRequestSchema } from "@/modules/work-orders/create/create.schema";
import type { CreateWorkOrderRequest } from "@/modules/work-orders/create/create.schema";
import { createWorkOrderApi } from "./create-work-order.api";

export function useCreateWorkOrderPresenter(): {
  form: UseFormReturn<CreateWorkOrderRequest>;
  isSubmitting: boolean;
  isMounted: boolean;
  handleSave: (e?: React.BaseSyntheticEvent) => Promise<void>;
  handleSend: (e?: React.BaseSyntheticEvent) => Promise<void>;
  handlePrint: () => void;
  canSave: boolean;
  canSend: boolean;
  canPrint: boolean;
  savedOnce: boolean;
  sentOnce: boolean;
} {
  const { user } = useAuth();
  const { toast } = useToast();

  const draftKey = `terral:draft:work-orders:create:${user?.id}`;

  const defaultFallback: DefaultValues<CreateWorkOrderRequest> = {
    order_date: new Date().toISOString().slice(0, 10),
    order_type: "trucking_only",
    vehicle_type: "internal",
    has_travel_allowance: false,
  };

  const form = useForm<CreateWorkOrderRequest>({
    resolver: zodResolver(createWorkOrderRequestSchema),
    defaultValues: readDraft<CreateWorkOrderRequest>(draftKey) || defaultFallback,
    mode: "onChange",
  });

  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const isDirtyAndValid = form.formState.isValid && form.formState.isDirty;
  const [savedOnce, setSavedOnce] = useState(false);
  const [sentOnce, setSentOnce] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const orderType = form.watch("order_type");

  useEffect(() => {
    if (form.formState.isDirty || form.formState.submitCount > 0) {
      form.trigger(["material_id", "delivery_order_number"]);
    }
  }, [orderType, form]);

  const handleSave = form.handleSubmit((values: CreateWorkOrderRequest) => {
    saveDraft(draftKey, values);
    setSavedOnce(true);
    toast.success("SPK berhasil disimpan. Lanjut Kirim SPK");
  });

  const handleSend = form.handleSubmit(async (values: CreateWorkOrderRequest) => {
    setIsSubmitting(true);

    try {
      const result = await createWorkOrderApi.create(values);

      if (!result.ok) {
        if (result.error.code === "DUPLICATE_DELIVERY_NOTE_NUMBER") {
          form.setError("delivery_note_number", {
            message: "No. Surat Jalan sudah terpakai",
          });
        } else if (result.error.code === "DUPLICATE_DELIVERY_ORDER_NUMBER") {
          form.setError("delivery_order_number", {
            message: "No. DO sudah terpakai",
          });
        } else if (result.error.code === "DUPLICATE_ENTRY") {
          form.setError("delivery_note_number", {
            message: "No. Surat Jalan dan No. DO sudah terpakai",
          });
          form.setError("delivery_order_number", {
            message: "No. Surat Jalan dan No. DO sudah terpakai",
          });
        } else {
          toast.error(result.error.message || "Gagal mengirim SPK");
        }

        return;
      }

      clearDraft(draftKey);
      setSentOnce(true);
      toast.success("SPK berhasil dikirim");
    } catch {
      toast.error("Terjadi kesalahan saat mengirim SPK");
    } finally {
      setIsSubmitting(false);
    }
  });

  const handlePrint = () => {
    window.print();
  };

  return {
    form,
    isSubmitting,
    isMounted,
    handleSave,
    handleSend,
    handlePrint,
    canSave: isDirtyAndValid,
    canSend: savedOnce && !isSubmitting,
    canPrint: sentOnce,
    savedOnce,
    sentOnce,
  };
}
