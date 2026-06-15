"use client";

import type { JSX } from "react";
import { Loader2, ArrowLeft, Circle, TicketCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";
import { AccordionSection } from "@/components/accordion-section";
import { Badge } from "@/components/badge";
import type { BadgeVariant } from "@/components/badge";
import Button from "@/components/button";
import { useDetailSpkPresenter } from "./detail-spk.presenter";
import { SectionOneDataGrid } from "@/features/work-orders/process/process-spk-impl/section-one-data-grid";
import { SectionTwoVolumeReadOnly } from "./detail-spk-impl/section-two-volume-readonly";
import { SectionThreeAttachmentsReadOnly } from "./detail-spk-impl/section-three-attachments-readonly";
import type { VoucherStatus } from "@terral/shared";
import { getWorkOrderBackRoute } from "@/features/work-orders/routing";

export type DetailSpkViewProps = {
  workOrderId: string;
};

type VoucherStatusConfig = {
  label: string;
  variant: BadgeVariant;
};

const VOUCHER_STATUS_MAP: Record<VoucherStatus, VoucherStatusConfig> = {
  redeemed: { label: "Voucher Ditukarkan", variant: "success" },
  active: { label: "Voucher Aktif", variant: "info" },
  invalidated: { label: "Voucher Dibatalkan", variant: "warning" },
};

function VoucherHeaderSlot({ workOrder }: { workOrder: WorkOrderDetail }): JSX.Element | null {
  const voucher = workOrder.primary_voucher;
  if (!voucher) return null;

  const config = VOUCHER_STATUS_MAP[voucher.status];
  const showBadge = workOrder.status !== "ongoing";

  return (
    <>
      {showBadge && (
        <>
          <Badge variant={config.variant}>
            <Circle size={8} strokeWidth={4} className="mr-1.5" />
            {config.label}
          </Badge>
          <div className="w-px h-5 bg-gray-200 mx-2" />
        </>
      )}
      <button
        type="button"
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

  const parentTitle = workOrder?.work_order_number ?? workOrderId;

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
      <PageHeader
        parentTitle={parentTitle}
        title="VIEW SPK"
        rightSlot={<VoucherHeaderSlot workOrder={workOrder} />}
      />

      <PageContent>
        <div className="space-y-4">
          <AccordionSection
            title="Section I — Detail SPK"
            expanded={isSectionOneExpanded}
            locked={false}
            onToggleAction={onToggleSectionOne}
          >
            <SectionOneDataGrid
              workOrder={workOrder}
              isSectionOneChecked={true}
              onSectionOneCheckedAction={() => {}}
            />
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
    </PageContainer>
  );
}
