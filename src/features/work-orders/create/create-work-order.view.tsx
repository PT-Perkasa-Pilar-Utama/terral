"use client";

import type { JSX } from "react";
import { Loader2 } from "lucide-react";
import { useCreateWorkOrderPresenter } from "./create-work-order.presenter";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";
import SpkActionButtons from "./create-work-order-impl/spk-action-buttons";
import { LeftColumn } from "./create-work-order-impl/left-column";
import { RightColumn } from "./create-work-order-impl/right-column";

export function CreateWorkOrderView(): JSX.Element {
  const {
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
    sentOnce,
    isTruckingOnly,
    hasTravelAllowance,
    allowanceAmount,
    isLoadingAllowance,
    draftLabels,
    updateLabel,
    hasPrinted,
  } = useCreateWorkOrderPresenter();

  return (
    <PageContainer>
      <PageHeader parentTitle="WORK ORDER MANAGEMENT (SPK)" title="BUAT SPK" />

      <PageContent description="Lengkapi formulir di bawah ini untuk membuat SPK baru.">
        {!isMounted ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="animate-spin text-gray-400" size={32} />
          </div>
        ) : (
          <form className="px-4 sm:px-6 pb-6">
            <div key={formKey} className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-5">
              <LeftColumn
                form={form}
                draftLabels={draftLabels}
                updateLabel={updateLabel}
                isTruckingOnly={isTruckingOnly}
              />
              <RightColumn
                form={form}
                draftLabels={draftLabels}
                updateLabel={updateLabel}
                isTruckingOnly={isTruckingOnly}
                hasTravelAllowance={hasTravelAllowance}
                allowanceAmount={allowanceAmount}
                isLoadingAllowance={isLoadingAllowance}
              />
            </div>

            <SpkActionButtons
              sentOnce={sentOnce}
              canSave={canSave}
              canSend={canSend}
              canPrint={canPrint}
              isSaving={isSaving}
              isSubmitting={isSubmitting}
              hasPrinted={hasPrinted}
              onSave={handleSave}
              onSend={handleSend}
              onPrint={handlePrint}
              onClear={handleClear}
            />
          </form>
        )}
      </PageContent>
    </PageContainer>
  );
}
