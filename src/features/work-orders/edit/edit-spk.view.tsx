"use client";

import { useEffect } from "react";
import type { JSX } from "react";
import { Loader2 } from "lucide-react";
import { useWorkOrderSidebar } from "@/contexts/work-order-sidebar-context";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";
import { useEditSpkPresenter } from "./edit-spk.presenter";
import { getSpkDisplayNumber } from "@/features/work-orders/routing";
import { EditLeftColumn } from "./edit-spk-impl/edit-left-column";
import { EditRightColumn } from "./edit-spk-impl/edit-right-column";
import { EditActionButtons } from "./edit-spk-impl/edit-action-buttons";

export type EditSpkViewProps = {
  workOrderId: string;
};

export function EditSpkView({ workOrderId }: EditSpkViewProps): JSX.Element {
  const {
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
    canEditTravelAllowanceToggle,
    onAllowanceAmountChange,
    draftLabels,
    updateLabelAction,
    userRole,
  } = useEditSpkPresenter(workOrderId);

  const { setActiveStatus } = useWorkOrderSidebar();

  useEffect(() => {
    if (workOrder) {
      setActiveStatus(workOrder.status);
    }
    return () => setActiveStatus(null);
  }, [workOrder, setActiveStatus]);

  const parentTitle = workOrder ? getSpkDisplayNumber(workOrder) : workOrderId;

  if (isLoading) {
    return (
      <PageContainer>
        <PageHeader parentTitle={parentTitle} title="EDIT SPK" />
        <div className="flex items-center justify-center p-12">
          <Loader2 className="animate-spin text-gray-400" size={32} />
        </div>
      </PageContainer>
    );
  }

  if (loadError || !workOrder) {
    return (
      <PageContainer>
        <PageHeader parentTitle={parentTitle} title="EDIT SPK" />
        <PageContent>
          <div className="text-center py-12">
            <p className="text-red-600 text-sm">{loadError ?? "Data SPK tidak ditemukan"}</p>
          </div>
        </PageContent>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <PageHeader parentTitle={parentTitle} title="EDIT SPK" />

      <PageContent description="Lengkapi formulir di bawah ini untuk mengedit data SPK.">
        <form className="px-4 sm:px-6 pb-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-5">
            <EditLeftColumn
              form={form}
              editableFields={editableFields}
              editingFields={editingFields}
              onToggleFieldAction={onToggleField}
              draftLabels={draftLabels}
              updateLabelAction={updateLabelAction}
              isTruckingOnly={isTruckingOnly}
            />
            <EditRightColumn
              form={form}
              editableFields={editableFields}
              editingFields={editingFields}
              onToggleFieldAction={onToggleField}
              draftLabels={draftLabels}
              updateLabelAction={updateLabelAction}
              isTruckingOnly={isTruckingOnly}
              hasTravelAllowance={hasTravelAllowance}
              allowanceAmount={allowanceAmount}
              isLoadingAllowance={isLoadingAllowance}
              canEditAllowanceAmount={canEditAllowanceAmount}
              canEditTravelAllowanceToggle={canEditTravelAllowanceToggle}
              onAllowanceAmountChangeAction={onAllowanceAmountChange}
              status={workOrder.status}
              userRole={userRole}
            />
          </div>

          <EditActionButtons
            canSave={canSave}
            canSend={canSend}
            isSaving={isSaving}
            isSubmitting={isSubmitting}
            savedOnce={savedOnce}
            onSaveAction={handleSave}
            onSendAction={handleSend}
            onBackAction={handleBack}
          />
        </form>
      </PageContent>
    </PageContainer>
  );
}
