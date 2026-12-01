"use client";

import { useState, useEffect } from "react";
import type { JSX } from "react";
import { Loader2, ArrowLeft, Save, Send, TicketCheck, Circle } from "lucide-react";
import { useRouter } from "next/navigation";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";
import { AccordionSection } from "@/components/accordion-section";
import { Badge } from "@/components/badge";
import Button from "@/components/button";
import { useWorkOrderSidebar } from "@/contexts/work-order-sidebar-context";
import { useProcessSpkPresenter } from "./process-spk.presenter";
import { SectionOneDataGrid } from "./process-spk-impl/section-one-data-grid";
import { SectionTwoVolumeForm } from "./process-spk-impl/section-two-volume-form";
import { VOUCHER_STATUS_PILL_LABEL } from "@terral/shared";
import { SectionThreeAttachments } from "./process-spk-impl/section-three-attachments";
import { getWorkOrderBackRoute, getSpkDisplayNumber } from "@/features/work-orders/routing";
import { VOUCHER_STATUS_VARIANT } from "@/features/work-orders/voucher-badge";
import { RedemptionHistoryModal } from "@/features/work-orders/detail/detail-spk-impl/redemption-history-modal";

export type ProcessSpkViewProps = {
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

  return (
    <>
      {primaryVoucher && (
        <Badge variant={VOUCHER_STATUS_VARIANT[primaryVoucher.status]}>
          <Circle size={8} strokeWidth={4} className="mr-1.5" />
          Voucher {VOUCHER_STATUS_PILL_LABEL[primaryVoucher.status]}
        </Badge>
      )}
      {additionalVoucher && (
        <Badge variant={VOUCHER_STATUS_VARIANT[additionalVoucher.status]}>
          <Circle size={8} strokeWidth={4} className="mr-1.5" />
          Voucher Tambahan {VOUCHER_STATUS_PILL_LABEL[additionalVoucher.status]}
        </Badge>
      )}
      {(primaryVoucher || additionalVoucher) && <div className="w-px h-5 bg-gray-200 mx-2" />}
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

export function ProcessSpkView({ workOrderId }: ProcessSpkViewProps): JSX.Element {
  const router = useRouter();
  const {
    workOrder,
    isLoading,
    loadError,
    processStep,
    isSectionOneExpanded,
    isSectionTwoExpanded,
    isSectionThreeExpanded,
    isSectionOneLocked,
    isSectionTwoLocked,
    isSectionThreeLocked,
    onToggleSectionOne,
    onToggleSectionTwo,
    onToggleSectionThree,
    onSectionOneChecked,
    volumeForm,
    handleSectionTwoSave,
    attachmentUpload,
    isSimpanEnabled,
    isKirimEnabled,
    isSimpanLoading,
    isKirimLoading,
    handleFooterSimpan,
    handleFooterKirim,
    mode,
    userRole,
  } = useProcessSpkPresenter(workOrderId);

  const { setActiveStatus } = useWorkOrderSidebar();

  useEffect(() => {
    if (workOrder) {
      setActiveStatus(workOrder.status);
    }
    return () => setActiveStatus(null);
  }, [workOrder, setActiveStatus]);

  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  // Only Fieldman 2 processes a Ready SPK. Anyone else who gets here (a typed URL, an old link)
  // goes back to the list instead of seeing Section II and III they cannot submit.
  const isNotAllowedToProcess =
    !isLoading && !!workOrder && mode === "process" && !!userRole && userRole !== "fieldman_2";

  useEffect(() => {
    if (isNotAllowedToProcess) router.replace(getWorkOrderBackRoute(workOrder?.status));
  }, [isNotAllowedToProcess, router, workOrder?.status]);

  const parentTitle = workOrder ? getSpkDisplayNumber(workOrder) : workOrderId;

  if (isLoading || isNotAllowedToProcess) {
    return (
      <PageContainer>
        <PageHeader parentTitle={parentTitle} title="PROSES SPK" />
        <div className="flex items-center justify-center p-12">
          <Loader2 className="animate-spin text-gray-400" size={32} />
        </div>
      </PageContainer>
    );
  }

  if (loadError || !workOrder) {
    return (
      <PageContainer>
        <PageHeader parentTitle={parentTitle} title="PROSES SPK" />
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
      <div className={isHistoryOpen ? "hidden" : "contents"}>
        <PageHeader
          parentTitle={parentTitle}
          title="PROSES SPK"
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
              locked={isSectionOneLocked}
              onToggleAction={onToggleSectionOne}
              badge={
                processStep !== "section_one" ? (
                  <Badge variant="success" className="ml-2">
                    Checked
                  </Badge>
                ) : undefined
              }
            >
              <SectionOneDataGrid
                workOrder={workOrder}
                onSectionOneCheckedAction={onSectionOneChecked}
                showEditButton={
                  (mode === "edit_done" && userRole === "super_admin") ||
                  (mode === "process" && userRole === "fieldman_2" && processStep === "section_one")
                }
                showCheckButton={mode === "process" && processStep === "section_one"}
              />
            </AccordionSection>

            <AccordionSection
              title="Section II — Detail Volume"
              expanded={isSectionTwoExpanded}
              locked={isSectionTwoLocked}
              onToggleAction={onToggleSectionTwo}
              badge={
                processStep === "section_three" || processStep === "all_complete" ? (
                  <Badge variant="success" className="ml-2">
                    Saved
                  </Badge>
                ) : undefined
              }
            >
              <SectionTwoVolumeForm
                form={volumeForm.form}
                computed={volumeForm.computed}
                isSaving={volumeForm.isSaving}
                isSaved={
                  volumeForm.isSaved ||
                  processStep === "section_three" ||
                  processStep === "all_complete"
                }
                onSaveAction={handleSectionTwoSave}
                onFieldChangeAction={volumeForm.handleFieldChange}
                isEditDoneMode={mode === "edit_done"}
              />
            </AccordionSection>

            <AccordionSection
              title="Section III — Detail Lampiran"
              expanded={isSectionThreeExpanded}
              locked={isSectionThreeLocked}
              onToggleAction={onToggleSectionThree}
            >
              <SectionThreeAttachments
                uploadedFiles={attachmentUpload.uploadedFiles}
                isUploading={attachmentUpload.isUploading}
                othersSlots={attachmentUpload.othersSlots}
                onFileSelectAction={attachmentUpload.handleFileSelect}
                onDeleteOthersFileAction={attachmentUpload.handleDeleteOthersFile}
                onAddOthersCardAction={attachmentUpload.handleAddOthersCard}
              />
            </AccordionSection>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 my-6 mx-4">
            <Button
              type="button"
              variant={mode === "edit_done" && userRole === "fieldman_2" ? "primary" : "outline"}
              onClick={() => {
                router.push(getWorkOrderBackRoute(workOrder?.status));
              }}
            >
              {mode === "edit_done" && userRole === "fieldman_2" ? (
                "Batal"
              ) : (
                <>
                  <ArrowLeft size={14} />
                  Kembali
                </>
              )}
            </Button>

            <Button
              type="button"
              variant={
                mode === "edit_done" && userRole === "fieldman_2" && !isSimpanEnabled
                  ? "outline"
                  : "primary"
              }
              disabled={!isSimpanEnabled}
              onClick={handleFooterSimpan}
              title={!isSimpanEnabled ? "Pastikan semua lampiran wajib sudah diupload" : undefined}
            >
              {isSimpanLoading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Save size={14} />
              )}
              {isSimpanLoading ? "Menyimpan..." : "Simpan"}
            </Button>

            <Button
              type="button"
              variant="primary"
              disabled={!isKirimEnabled}
              onClick={handleFooterKirim}
              title={!isKirimEnabled ? "Pastikan data sudah disimpan sebelum mengirim" : undefined}
            >
              {isKirimLoading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              {isKirimLoading ? "Memproses..." : "Kirim"}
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
