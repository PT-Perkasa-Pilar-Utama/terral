"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import type { UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { saveDraft, readDraft, clearDraft } from "@/lib/local-draft";
import { mapApiErrorToFormErrors } from "@/lib/api-errors";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useWorkOrderSidebar } from "@/contexts/work-order-sidebar-context";
import { createWorkOrderRequestSchema } from "@/modules/work-orders/create/create.schema";
import type { CreateWorkOrderRequest } from "@/modules/work-orders/create/create.schema";
import {
  createWorkOrderApi,
  downloadCreatedWorkOrderFiles,
  openPrintTabs,
  PDF_DOWNLOAD_FAILED_MESSAGE,
} from "./create-work-order.api";
import type { CreatedWorkOrderFiles } from "./create-work-order.api";
import { buildDefaults, initialValues } from "./create-work-order.defaults";

export function useCreateWorkOrderPresenter(): {
  form: UseFormReturn<CreateWorkOrderRequest>;
  isSaving: boolean;
  isSubmitting: boolean;
  isMounted: boolean;
  handleSave: (e?: React.BaseSyntheticEvent) => Promise<void>;
  handleSend: (e?: React.BaseSyntheticEvent) => Promise<void>;
  handlePrint: () => Promise<void>;
  handleClear: () => void;
  formKey: number;
  canSave: boolean;
  canSend: boolean;
  canPrint: boolean;
  hasPrinted: boolean;
  savedOnce: boolean;
  sentOnce: boolean;
  isTruckingOnly: boolean;
  hasTravelAllowance: boolean;
  allowanceAmount: number | null;
  isLoadingAllowance: boolean;
  draftLabels: Record<string, string>;
  updateLabel: (field: string, label: string | null) => void;
} {
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const { refreshCounts } = useWorkOrderSidebar();

  const draftKey = `terral:draft:work-orders:create:${user?.id}`;
  const labelsDraftKey = `terral:draft:work-orders:create-labels:${user?.id}`;

  const form = useForm<CreateWorkOrderRequest>({
    resolver: zodResolver(createWorkOrderRequestSchema),
    defaultValues: initialValues(draftKey),
    mode: "onChange",
  });

  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const [draftLabels, setDraftLabels] = useState<Record<string, string>>(() => {
    return readDraft(labelsDraftKey) || {};
  });

  const updateLabel = (field: string, label: string | null) => {
    setDraftLabels((prev) => {
      const next = { ...prev };
      if (label) next[field] = label;
      else delete next[field];
      return next;
    });
  };

  const [savedOnce, setSavedOnce] = useState(false);
  const [sentOnce, setSentOnce] = useState(false);
  const [created, setCreated] = useState<CreatedWorkOrderFiles | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasPrinted, setHasPrinted] = useState(false);
  const isPrintingRef = useRef(false);
  // Bumped by handleClear to remount the form fields (see handleClear).
  const [formKey, setFormKey] = useState(0);

  useEffect(() => {
    const subscription = form.watch(() => {
      if (savedOnce) setSavedOnce(false);
    });
    return () => subscription.unsubscribe();
  }, [form, savedOnce]);

  const vehicleType = form.watch("vehicle_type");
  const previousVehicleTypeRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (
      previousVehicleTypeRef.current !== undefined &&
      previousVehicleTypeRef.current !== vehicleType
    ) {
      form.resetField("vehicle_id", { defaultValue: "" });
      void form.trigger("vehicle_id");
      updateLabel("vehicle_id", null);
    }
    previousVehicleTypeRef.current = vehicleType;
  }, [vehicleType, form]);

  const originId = form.watch("origin_location_id");
  const destinationId = form.watch("destination_location_id");
  const vehicleId = form.watch("vehicle_id");
  const hasTravelAllowance = form.watch("has_travel_allowance");
  const orderType = form.watch("order_type");
  const isTruckingOnly = orderType === "trucking_only";

  const [allowanceAmount, setAllowanceAmount] = useState<number | null>(null);
  const [isLoadingAllowance, setIsLoadingAllowance] = useState(false);

  useEffect(() => {
    if (form.formState.isDirty || form.formState.submitCount > 0) {
      form.trigger(["material_id", "delivery_order_number"]);
    }
  }, [orderType, form]);

  useEffect(() => {
    async function fetchAllowance() {
      if (hasTravelAllowance) {
        if (!originId || !destinationId || !vehicleId) {
          form.setValue("has_travel_allowance", false, {
            shouldDirty: true,
            shouldValidate: true,
          });
          toast.error("Pilih Lokasi Asal, Tujuan, dan Kendaraan terlebih dahulu");
          setAllowanceAmount(null);
          return;
        }

        setIsLoadingAllowance(true);
        setAllowanceAmount(null);

        try {
          const res = await createWorkOrderApi.lookupTravelAllowance(
            originId,
            destinationId,
            vehicleId,
          );

          if (res.ok) {
            setAllowanceAmount(res.data.amount);
          } else {
            form.setValue("has_travel_allowance", false, {
              shouldDirty: true,
              shouldValidate: true,
            });
            toast.error("Uang Jalan tidak ditemukan untuk rute ini");
          }
        } catch {
          form.setValue("has_travel_allowance", false, {
            shouldDirty: true,
            shouldValidate: true,
          });
          toast.error("Terjadi kesalahan saat mengecek Uang Jalan");
        } finally {
          setIsLoadingAllowance(false);
        }
      } else {
        setAllowanceAmount(null);
      }
    }

    fetchAllowance();
  }, [hasTravelAllowance, originId, destinationId, vehicleId, form, toast]);

  const handleSave = form.handleSubmit(async (values: CreateWorkOrderRequest) => {
    setIsSaving(true);

    try {
      const checkResult = await createWorkOrderApi.checkDuplicate(
        values.delivery_note_number,
        values.delivery_order_number && values.delivery_order_number.trim() !== ""
          ? values.delivery_order_number
          : null,
      );

      if (!checkResult.ok) {
        mapApiErrorToFormErrors(checkResult.error, form.setError, () => {
          toast.error(checkResult.error.message || "Terjadi kesalahan saat memvalidasi data");
        });
        return;
      }

      saveDraft(draftKey, values);
      saveDraft(labelsDraftKey, draftLabels);
      setSavedOnce(true);
      toast.success("SPK berhasil disimpan. Lanjut Kirim SPK");
    } catch {
      toast.error("Terjadi kesalahan jaringan saat memvalidasi data");
    } finally {
      setIsSaving(false);
    }
  });

  const handleSend = form.handleSubmit(async (values: CreateWorkOrderRequest) => {
    setIsSubmitting(true);

    try {
      const result = await createWorkOrderApi.create(values);

      if (!result.ok) {
        mapApiErrorToFormErrors(result.error, form.setError, () => {
          toast.error(result.error.message || "Gagal mengirim SPK");
        });
        return;
      }
      setCreated({
        workOrderId: result.data.id,
        workOrderNumber: result.data.work_order_number,
        orderDate: result.data.order_date,
        primaryVoucherId: result.data.primary_voucher_id || null,
      });
      refreshCounts();

      clearDraft(draftKey);
      clearDraft(labelsDraftKey);
      setSentOnce(true);
      toast.success("SPK berhasil dikirim");
    } catch {
      toast.error("Terjadi kesalahan saat mengirim SPK");
    } finally {
      setIsSubmitting(false);
    }
  });

  // Cetak opens the print tabs, then this tab downloads the PDFs and returns to Ongoing.
  const handlePrint = async (): Promise<void> => {
    if (!created || isPrintingRef.current) return;
    isPrintingRef.current = true;
    setHasPrinted(true);

    openPrintTabs(created);
    if (!(await downloadCreatedWorkOrderFiles(created))) {
      toast.error(PDF_DOWNLOAD_FAILED_MESSAGE);
    }
    router.push("/work-orders/ongoing");
  };

  // Clear drops both draft keys, the in-memory autocomplete labels, and resets
  // the form without navigating. AutocompleteField keeps its text in internal
  // state and only clears it when `value` becomes exactly "" while unfocused,
  // which form.reset() does not produce, so bumping formKey remounts the fields.
  const handleClear = (): void => {
    clearDraft(draftKey);
    clearDraft(labelsDraftKey);
    setDraftLabels({});
    form.reset(buildDefaults());
    // Prevent the vehicle_type watcher below from mistaking this reset for a
    // user-driven type change and re-validating the now-empty vehicle_id.
    previousVehicleTypeRef.current = undefined;
    setSavedOnce(false);
    setFormKey((prev) => prev + 1);
  };

  const isValid = form.formState.isValid;

  const canSave = isValid && !savedOnce && !sentOnce;
  const canSend = savedOnce && !sentOnce && !isSubmitting;
  const canPrint = sentOnce;

  return {
    form,
    isSaving,
    isSubmitting,
    isMounted,
    handleSave,
    handleSend,
    handlePrint,
    handleClear,
    formKey,
    canSave,
    canSend,
    canPrint,
    hasPrinted,
    savedOnce,
    sentOnce,
    isTruckingOnly,
    hasTravelAllowance,
    allowanceAmount,
    isLoadingAllowance,
    draftLabels,
    updateLabel,
  };
}
