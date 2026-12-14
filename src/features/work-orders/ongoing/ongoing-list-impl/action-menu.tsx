"use client";

import type { JSX } from "react";
import { useState, useRef } from "react";
import { Edit2, Printer, FileText, CheckSquare, Banknote } from "lucide-react";
import { ongoingListApi } from "../ongoing-list.api";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";
import { useToast } from "@/hooks/use-toast";
import { useWorkOrderSidebar } from "@/contexts/work-order-sidebar-context";
import TableActionMenu, {
  TableActionLink,
  TableActionButton,
} from "@/components/data-table/table-action-menu";
import type { TableActionMenuRef } from "@/components/data-table/table-action-menu";

export type ActionMenuProps = {
  item: WorkOrderListItem;
  userRole?: string | undefined;
  onRefetchAction: () => void;
};

export default function ActionMenu({
  item,
  userRole,
  onRefetchAction,
}: ActionMenuProps): JSX.Element | null {
  const isFieldman2 = userRole === "fieldman_2";

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReprintingPrimary, setIsReprintingPrimary] = useState(false);
  const [isReprintingAdditional, setIsReprintingAdditional] = useState(false);

  const actionMenuRef = useRef<TableActionMenuRef>(null);
  const { toast } = useToast();
  const { refreshCounts } = useWorkOrderSidebar();

  const hasTravelAllowance = item.travel_allowance_amount > 0;
  const hasAdditionalAllowance = item.additional_travel_allowance_amount > 0;

  const isPrimaryVoucherRedeemed = item.primary_voucher_status === "redeemed";
  const hasPrimaryVoucherWithKnownStatus =
    item.primary_voucher_id !== null && item.primary_voucher_status !== null;

  const isAdditionalVoucherRedeemed = item.additional_voucher_status === "redeemed";
  const hasAdditionalVoucherWithKnownStatus =
    item.additional_voucher_id !== null && item.additional_voucher_status !== null;

  const handleSubmit = async (): Promise<void> => {
    setIsSubmitting(true);
    const res = await ongoingListApi.submitWorkOrder(item.id);
    setIsSubmitting(false);

    if (res.ok) {
      actionMenuRef.current?.closeMenu();
      toast.success("SPK berhasil diselesaikan");
      onRefetchAction();
      refreshCounts();
    } else {
      toast.error(res.error.message || "Gagal menyelesaikan SPK");
    }
  };

  const handleReprintPrimary = async (): Promise<void> => {
    if (!item.primary_voucher_id) return;
    if (isPrimaryVoucherRedeemed) {
      actionMenuRef.current?.closeMenu();
      window.open(`/print/vouchers/${item.primary_voucher_id}`, "_blank");
      return;
    }
    setIsReprintingPrimary(true);
    const res = await ongoingListApi.reprintPrimaryVoucher(item.primary_voucher_id);
    setIsReprintingPrimary(false);

    if (res.ok) {
      actionMenuRef.current?.closeMenu();
      window.open(res.data.print_url, "_blank");
      toast.success("Voucher berhasil dicetak ulang");
    } else {
      toast.error(res.error.message || "Gagal mencetak ulang voucher");
    }
  };

  const handleReprintAdditional = async (): Promise<void> => {
    if (!item.additional_voucher_id) return;
    if (isAdditionalVoucherRedeemed) {
      actionMenuRef.current?.closeMenu();
      window.open(`/print/additional-vouchers/${item.additional_voucher_id}`, "_blank");
      return;
    }
    setIsReprintingAdditional(true);
    const res = await ongoingListApi.reprintAdditionalVoucher(item.additional_voucher_id);
    setIsReprintingAdditional(false);

    if (res.ok) {
      actionMenuRef.current?.closeMenu();
      window.open(res.data.print_url, "_blank");
      toast.success("Voucher tambahan berhasil dicetak ulang");
    } else {
      toast.error(res.error.message || "Gagal mencetak ulang voucher tambahan");
    }
  };

  if (userRole === "cashier") return null;

  return (
    <TableActionMenu ref={actionMenuRef}>
      {isFieldman2 ? (
        <>
          <TableActionLink
            href={`/work-orders/${item.id}/detail`}
            onClickAction={() => actionMenuRef.current?.closeMenu()}
            icon={<FileText size={14} />}
          >
            Detail SPK
          </TableActionLink>

          <TableActionButton
            onClickAction={handleSubmit}
            disabled={isSubmitting}
            isLoading={isSubmitting}
            icon={<CheckSquare size={14} />}
            title={isSubmitting ? "Sedang memproses" : undefined}
          >
            Selesai
          </TableActionButton>
        </>
      ) : (
        <>
          {userRole === "super_admin" && (
            <TableActionLink
              href={`/work-orders/${item.id}/detail`}
              onClickAction={() => actionMenuRef.current?.closeMenu()}
              icon={<FileText size={14} />}
            >
              Detail SPK
            </TableActionLink>
          )}

          <TableActionLink
            href={`/work-orders/${item.id}/edit`}
            onClickAction={() => actionMenuRef.current?.closeMenu()}
            icon={<Edit2 size={14} />}
          >
            Edit SPK
          </TableActionLink>

          {userRole === "super_admin" && isPrimaryVoucherRedeemed && !hasAdditionalAllowance && (
            <TableActionLink
              href={`/work-orders/${item.id}/add-allowance`}
              onClickAction={() => actionMenuRef.current?.closeMenu()}
              icon={<Banknote size={14} />}
            >
              Penambah UJ
            </TableActionLink>
          )}

          <TableActionLink
            href={`/print/work-orders/${item.id}`}
            target="_blank"
            onClickAction={() => actionMenuRef.current?.closeMenu()}
            icon={<Printer size={14} />}
          >
            Reprint SPK
          </TableActionLink>

          {hasTravelAllowance && hasPrimaryVoucherWithKnownStatus && (
            <TableActionButton
              onClickAction={handleReprintPrimary}
              disabled={isReprintingPrimary}
              isLoading={isReprintingPrimary}
              icon={<Printer size={14} />}
              title={isReprintingPrimary ? "Sedang mencetak ulang voucher" : undefined}
            >
              Reprint Voucher UJ
            </TableActionButton>
          )}

          {hasAdditionalAllowance && hasAdditionalVoucherWithKnownStatus && (
            <TableActionButton
              onClickAction={handleReprintAdditional}
              disabled={isReprintingAdditional}
              isLoading={isReprintingAdditional}
              icon={<Printer size={14} />}
              title={isReprintingAdditional ? "Sedang mencetak ulang voucher tambahan" : undefined}
            >
              Print Voucher UJ Tambahan
            </TableActionButton>
          )}
        </>
      )}
    </TableActionMenu>
  );
}
