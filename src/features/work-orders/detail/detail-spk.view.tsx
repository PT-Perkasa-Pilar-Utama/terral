"use client";

import { useState, useEffect } from "react";
import type { JSX } from "react";
import { Loader2, ArrowLeft, Circle, TicketCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";
import { AccordionSection } from "@/components/accordion-section";
import { Badge } from "@/components/badge";
import Button from "@/components/button";
import { useWorkOrderSidebar } from "@/contexts/work-order-sidebar-context";
import { useDetailSpkPresenter } from "./detail-spk.presenter";
import { SectionOneDataGrid } from "@/features/work-orders/process/process-spk-impl/section-one-data-grid";
import { SectionTwoVolumeReadOnly } from "./detail-spk-impl/section-two-volume-readonly";
import { SectionThreeAttachmentsReadOnly } from "./detail-spk-impl/section-three-attachments-readonly";
import { VOUCHER_STATUS_PILL_LABEL } from "@terral/shared";
import { getWorkOrderBackRoute, getSpkDisplayNumber } from "@/features/work-orders/routing";
import { VOUCHER_STATUS_VARIANT } from "@/features/work-orders/voucher-badge";
import { RedemptionHistoryModal } from "./detail-spk-impl/redemption-history-modal";

export type DetailSpkViewProps = {
  workOrderId: string;
};

function VoucherHeaderSlot({
  workOrder,
  onOpenHistoryAction,
}: {
  workOrder: WorkOrderDetail;
  onOpenHistoryAction: () => void;
}): JSX.Element | null {
  const primaryVoucher = workOrder.primary_voucher;
  const additionalVoucher = workOrder.additional_voucher;

  if (!primaryVoucher && !additionalVoucher) return null;
  const showBadge = workOrder.status !== "ongoing";

  return (
    <>
      {showBadge && primaryVoucher && (
        <Badge variant={VOUCHER_STATUS_VARIANT[primaryVoucher.status]}>
          <Circle size={8} strokeWidth={4} className="mr-1.5" />
          Voucher {VOUCHER_STATUS_PILL_LABEL[primaryVoucher.status]}
        </Badge>
      )}
      {showBadge && additionalVoucher && (
        <Badge variant={VOUCHER_STATUS_VARIANT[additionalVoucher.status]} className="ml-2">
          <Circle size={8} strokeWidth={4} className="mr-1.5" />
          Voucher Tambahan {VOUCHER_STATUS_PILL_LABEL[additionalVoucher.status]}
        </Badge>
      )}
      {showBadge && (primaryVoucher || additionalVoucher) && (
        <div className="w-px h-5 bg-gray-200 mx-2" />
      )}
      <button
        type="button"
        onClick={onOpenHistoryAction}
        className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 transition-colors cursor-pointer"
        aria-label="Riwayat Pencairan"
        title="Riwayat Pencairan"
      >
        <TicketCheck size={18} />
        Riwayat Pencairan
      </button>
    </>
  );
}

export function DetailSpkView({ workOrderId }: DetailSpkViewProps): JSX.Element {
  const router = useRouter();
  const {
    workOrder,
    isLoading,
    loadError,
    isSectionOneExpanded,
    isSectionTwoExpanded,
    isSectionThreeExpanded,
    onToggleSectionOne,
    onToggleSectionTwo,
    onToggleSectionThree,
  } = useDetailSpkPresenter(workOrderId);

  const { setActiveStatus } = useWorkOrderSidebar();

  useEffect(() => {
    if (workOrder) {
      setActiveStatus(workOrder.status);
    }
    return () => setActiveStatus(null);
  }, [workOrder, setActiveStatus]);

  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const parentTitle = workOrder ? getSpkDisplayNumber(workOrder) : workOrderId;

  if (isLoading) {
    return (
      <PageContainer>
        <PageHeader parentTitle={parentTitle} title="VIEW SPK" />
        <div className="flex items-center justify-center p-12">
          <Loader2 className="animate-spin text-gray-400" size={32} />
        </div>
      </PageContainer>
    );
  }

  if (loadError || !workOrder) {
    return (
      <PageContainer>
        <PageHeader parentTitle={parentTitle} title="VIEW SPK" />
        <PageContent>
          <div className="text-center py-12">
            <p className="text-red-600 text-sm">{loadError ?? "Data SPK tidak ditemukan"}</p>
          </div>
        </PageContent>
      </PageContainer>
    );
  }

  const isLocked = workOrder.status !== "done";

  return (
    <PageContainer>
      <div className={isHistoryOpen ? "hidden" : "contents"}>
        <PageHeader
          parentTitle={parentTitle}
          title="VIEW SPK"
          rightSlot={
            <VoucherHeaderSlot
              workOrder={workOrder}
              onOpenHistoryAction={() => setIsHistoryOpen(true)}
            />
          }
        />

        <PageContent>
          <div className="space-y-4">
            <AccordionSection
              title="Section I — Detail SPK"
              expanded={isSectionOneExpanded}
              locked={false}
              onToggleAction={onToggleSectionOne}
            >
              <SectionOneDataGrid workOrder={workOrder} onSectionOneCheckedAction={() => {}} />
            </AccordionSection>

            <AccordionSection
              title="Section II — Detail Volume"
              expanded={isSectionTwoExpanded}
              locked={isLocked}
              onToggleAction={onToggleSectionTwo}
            >
              {workOrder.status === "done" && workOrder.volume ? (
                <SectionTwoVolumeReadOnly volume={workOrder.volume} />
              ) : (
                <div className="bg-white p-8 flex items-center justify-center text-gray-500 text-sm">
                  Data belum tersedia
                </div>
              )}
            </AccordionSection>

            <AccordionSection
              title="Section III — Detail Lampiran"
              expanded={isSectionThreeExpanded}
              locked={isLocked}
              onToggleAction={onToggleSectionThree}
            >
              {workOrder.status === "done" ? (
                <SectionThreeAttachmentsReadOnly attachments={workOrder.attachments} />
              ) : (
                <div className="bg-white p-8 flex items-center justify-center text-gray-500 text-sm">
                  Data belum tersedia
                </div>
              )}
            </AccordionSection>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 my-6 mx-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                router.push(getWorkOrderBackRoute(workOrder?.status));
              }}
            >
              <ArrowLeft size={14} />
              Kembali
            </Button>
          </div>
        </PageContent>
      </div>

      <RedemptionHistoryModal
        workOrder={workOrder}
        open={isHistoryOpen}
        onCloseAction={() => setIsHistoryOpen(false)}
      />
    </PageContainer>
  );
}
