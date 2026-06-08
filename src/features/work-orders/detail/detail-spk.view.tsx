"use client";

import type { JSX } from "react";
import { Loader2, ArrowLeft, Circle } from "lucide-react";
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
import type { VoucherStatus } from "@terral/shared";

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

  return (
    <>
      <Badge variant={config.variant}>
        <Circle size={8} strokeWidth={4} className="mr-1.5" />
        {config.label}
      </Badge>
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

  const isOngoing = workOrder.status === "ongoing" || workOrder.status === "ready_to_process";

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
            locked={isOngoing}
            onToggleAction={onToggleSectionTwo}
          >
            <div className="bg-white p-8 flex items-center justify-center text-gray-500 text-sm">
              Data belum tersedia
            </div>
          </AccordionSection>

          <AccordionSection
            title="Section III — Detail Lampiran"
            expanded={isSectionThreeExpanded}
            locked={isOngoing}
            onToggleAction={onToggleSectionThree}
          >
            <div className="bg-white p-8 flex items-center justify-center text-gray-500 text-sm">
              Data belum tersedia
            </div>
          </AccordionSection>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 my-6 mx-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              const status = workOrder?.status;
              if (status === "done") router.push("/work-orders/done");
              else if (status === "ready_to_process") router.push("/work-orders/ready");
              else router.push("/work-orders/ongoing");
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
