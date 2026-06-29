"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useForm } from "react-hook-form";
import type { UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { saveDraft, readDraft, clearDraft } from "@/lib/local-draft";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";
import { editSpkApi } from "./edit-spk.api";
import { getEditableFields } from "./edit-spk-impl/field-permissions";
import type { EditableFieldKey } from "./edit-spk-impl/field-permissions";
import {
  buildFormDefaults,
  buildLabelsFromDetail,
  computePatch,
} from "./edit-spk-impl/edit-form-helpers";
import type { EditFormValues } from "./edit-spk-impl/edit-form-helpers";
import { getWorkOrderBackRoute } from "@/features/work-orders/routing";
import { createWorkOrderRequestSchema } from "@/modules/work-orders/create/create.schema";

// Note: We re-export EditFormValues here so that view and column components
// can import it directly from the presenter barrel, keeping imports clean.
export type { EditFormValues };

export type EditSpkPresenterReturn = {
  workOrder: WorkOrderDetail | null;
  isLoading: boolean;
  loadError: string | null;
  form: UseFormReturn<EditFormValues>;
  editableFields: ReadonlySet<EditableFieldKey>;
  editingFields: ReadonlySet<string>;
  onToggleField: (field: string) => void;
  canSave: boolean;
  canSend: boolean;
  isSaving: boolean;
  isSubmitting: boolean;
  savedOnce: boolean;
  handleSave: () => void;
  handleSend: () => void;
  handleBack: () => void;
  isTruckingOnly: boolean;
  hasTravelAllowance: boolean;
  allowanceAmount: number | null;
  isLoadingAllowance: boolean;
  canEditAllowanceAmount: boolean;
  onAllowanceAmountChange: (amount: number) => void;
  draftLabels: Record<string, string>;
  updateLabelAction: (field: string, label: string | null) => void;
};

export function useEditSpkPresenter(workOrderId: string): EditSpkPresenterReturn {
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const userId = user?.id ?? "anonymous";
  const userRole = user?.role ?? "";

  const draftKey = `terral:draft:work-orders:edit:${workOrderId}:${userId}`;
  const labelsDraftKey = `terral:draft:work-orders:edit-labels:${workOrderId}:${userId}`;

  const [workOrder, setWorkOrder] = useState<WorkOrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [originalValues, setOriginalValues] = useState<EditFormValues | null>(null);

  const form = useForm<EditFormValues>({
    resolver: zodResolver(createWorkOrderRequestSchema),
    mode: "onChange",
  });

  const [editingFields, setEditingFields] = useState<Set<string>>(new Set());
  const [hasAnyFieldEdited, setHasAnyFieldEdited] = useState(false);
  const [savedOnce, setSavedOnce] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [draftLabels, setDraftLabels] = useState<Record<string, string>>(() => {
    return readDraft<Record<string, string>>(labelsDraftKey) ?? {};
  });

  const [allowanceAmount, setAllowanceAmount] = useState<number | null>(null);
  const [isLoadingAllowance, setIsLoadingAllowance] = useState(false);

  const status = workOrder?.status ?? "ongoing";
  const editableFields = useMemo(() => getEditableFields(userRole, status), [userRole, status]);

  // Note: We fetch the detail on mount to populate the form with the latest server state
  // before applying any local drafts.
  useEffect(() => {
    async function fetchDetail(): Promise<void> {
      setIsLoading(true);
      setLoadError(null);
      const result = await editSpkApi.getDetail(workOrderId);
      if (result.ok) {
        const wo = result.data;
        setWorkOrder(wo);
        const defaults = buildFormDefaults(wo);
        setOriginalValues(defaults);

        // Note: We apply local draft values on top of server data so users don't lose
        // unsubmitted changes if they accidentally refresh or navigate away.
        const draft = readDraft<EditFormValues>(draftKey);
        const formValues = draft ?? defaults;
        form.reset(formValues);

        // Note: The UI needs human-readable labels for relational fields (like customer name),
        // so we seed the draft labels with server data to avoid immediate API lookups on render.
        const serverLabels = buildLabelsFromDetail(wo);
        const storedLabels = readDraft<Record<string, string>>(labelsDraftKey);
        setDraftLabels({ ...serverLabels, ...storedLabels });

        if (wo.has_travel_allowance) {
          setAllowanceAmount(wo.travel_allowance_amount);
        }
      } else {
        setLoadError(result.error.message);
        toast.error(result.error.message);
      }
      setIsLoading(false);
    }
    fetchDetail();
    // Only run on mount and when workOrderId changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workOrderId]);

  const updateLabelAction = useCallback((field: string, label: string | null) => {
    setDraftLabels((prev) => {
      const next = { ...prev };
      if (label) next[field] = label;
      else delete next[field];
      return next;
    });
  }, []);

  // Toggle field editing state (pencil ↔ check)
  const onToggleField = useCallback((field: string) => {
    setEditingFields((prev) => {
      const next = new Set(prev);
      if (next.has(field)) {
        next.delete(field);
      } else {
        if (next.size > 0) return prev;
        next.add(field);
        setHasAnyFieldEdited(true);
      }
      return next;
    });
  }, []);

  // Watch form values
  const hasTravelAllowance = form.watch("has_travel_allowance") ?? false;
  const originId = form.watch("origin_location_id");
  const destinationId = form.watch("destination_location_id");
  const vehicleId = form.watch("vehicle_id");
  const orderType = form.watch("order_type");
  const isTruckingOnly = orderType === "trucking_only";

  // Note: We must re-calculate travel allowance dynamically whenever origin or destination
  // changes because the rate is tied strictly to the route pairing.
  useEffect(() => {
    async function fetchAllowance(): Promise<void> {
      if (!hasTravelAllowance || !originId || !destinationId || !vehicleId) {
        if (!hasTravelAllowance) setAllowanceAmount(null);
        return;
      }

      // Note: If the user hasn't changed the route or vehicle from the original data,
      // and the SPK already has travel allowance, we should use the existing amount
      // instead of re-fetching. This prevents overriding the saved value on mount
      // if the master data rate has changed or is no longer available.
      if (
        workOrder &&
        originalValues &&
        originalValues.has_travel_allowance &&
        originId === originalValues.origin_location_id &&
        destinationId === originalValues.destination_location_id &&
        vehicleId === originalValues.vehicle_id
      ) {
        setAllowanceAmount(workOrder.travel_allowance_amount);
        return;
      }

      setIsLoadingAllowance(true);
      setAllowanceAmount(null);

      const res = await editSpkApi.lookupTravelAllowance(originId, destinationId, vehicleId);
      if (res.ok) {
        setAllowanceAmount(res.data.amount);
      } else {
        toast.error("Uang Jalan tidak ditemukan untuk rute ini");
      }
      setIsLoadingAllowance(false);
    }

    fetchAllowance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasTravelAllowance, originId, destinationId, vehicleId]);

  // Super Admin can manually override the travel allowance amount
  const canEditAllowanceAmount =
    userRole === "super_admin" && editableFields.has("has_travel_allowance");

  const onAllowanceAmountChange = useCallback((amount: number) => {
    setAllowanceAmount(amount);
  }, []);

  // Note: If the user changes any field after a successful save, we must reset the saved state
  // so the 'Kirim' button is disabled until they save their new changes again.
  useEffect(() => {
    const subscription = form.watch(() => {
      if (savedOnce) setSavedOnce(false);
    });
    return () => subscription.unsubscribe();
  }, [form, savedOnce]);

  const canSave =
    form.formState.isValid && hasAnyFieldEdited && !savedOnce && editingFields.size === 0;
  const canSend = savedOnce && !isSubmitting;

  const handleSave = useCallback(() => {
    const values = form.getValues();
    setIsSaving(true);
    saveDraft(draftKey, values);
    saveDraft(labelsDraftKey, draftLabels);
    setSavedOnce(true);
    setIsSaving(false);
    toast.success("Perubahan SPK berhasil disimpan");
  }, [form, draftKey, labelsDraftKey, draftLabels, toast]);

  const handleSend = useCallback(async () => {
    if (!originalValues) return;

    setIsSubmitting(true);
    const currentValues = form.getValues();
    const patch = computePatch(originalValues, currentValues, editableFields);

    // Include manual travel allowance amount override for Super Admin
    if (canEditAllowanceAmount && allowanceAmount !== null) {
      patch.travel_allowance_amount = allowanceAmount;
    }

    const result = await editSpkApi.updateWorkOrder(workOrderId, patch);
    if (result.ok) {
      clearDraft(draftKey);
      clearDraft(labelsDraftKey);
      toast.success("Perubahan SPK berhasil dikirim");
      router.push(getWorkOrderBackRoute(workOrder?.status));
    } else {
      toast.error(result.error.message || "Gagal mengirim perubahan SPK");
    }
    setIsSubmitting(false);
  }, [
    originalValues,
    form,
    workOrderId,
    draftKey,
    labelsDraftKey,
    editableFields,
    canEditAllowanceAmount,
    allowanceAmount,
    toast,
    router,
    workOrder,
  ]);

  const handleBack = useCallback(() => {
    router.push(getWorkOrderBackRoute(workOrder?.status));
  }, [router, workOrder?.status]);

  return {
    workOrder,
    isLoading,
    loadError,
    form,
    editableFields,
    editingFields,
    onToggleField,
    canSave,
    canSend,
    isSaving,
    isSubmitting,
    savedOnce,
    handleSave,
    handleSend,
    handleBack,
    isTruckingOnly,
    hasTravelAllowance,
    allowanceAmount,
    isLoadingAllowance,
    canEditAllowanceAmount,
    onAllowanceAmountChange,
    draftLabels,
    updateLabelAction,
  };
}
