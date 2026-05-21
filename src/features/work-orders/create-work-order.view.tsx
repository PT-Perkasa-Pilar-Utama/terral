"use client";

import type { JSX } from "react";
import { Loader2 } from "lucide-react";
import { useCreateWorkOrderPresenter } from "./create-work-order.presenter";
import { PageHeader } from "@/components/page-header";
import SpkActionButtons from "@/components/work-orders/spk-action-buttons";
import { LeftColumn } from "./create-work-order-impl/left-column";
import { RightColumn } from "./create-work-order-impl/right-column";

export function CreateWorkOrderView(): JSX.Element {
  const {
    form,
    isSubmitting,
    isMounted,
    handleSave,
    handleSend,
    handlePrint,
    canSave,
    canSend,
    canPrint,
    savedOnce,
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
    <div className="flex-1 flex flex-col relative bg-gray-50/30 min-h-screen">
      <PageHeader parentTitle="WORK ORDER MANAGEMENT (SPK)" title="CREATE SPK" />

      <div className="p-4 sm:p-6 max-w-7xl mx-auto w-full">
        <p className="text-gray-500 text-xs sm:text-sm mb-6">
          Lengkapi formulir di bawah ini untuk membuat SPK baru.
        </p>

        {!isMounted ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="animate-spin text-gray-400" size={32} />
          </div>
        ) : (
          <form>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-5">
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
              savedOnce={savedOnce}
              sentOnce={sentOnce}
              canSave={canSave}
              canSend={canSend}
              canPrint={canPrint}
              isSubmitting={isSubmitting}
              hasPrinted={hasPrinted}
              onSave={handleSave}
              onSend={handleSend}
              onPrint={handlePrint}
            />
          </form>
        )}
      </div>
    </div>
  );
}
