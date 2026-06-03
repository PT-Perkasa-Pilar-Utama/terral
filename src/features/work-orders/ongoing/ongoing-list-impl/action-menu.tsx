"use client";

import type { JSX } from "react";
import { useState, useRef } from "react";
import { Edit2, Printer, FileText, CheckSquare } from "lucide-react";
import { ongoingListApi } from "../ongoing-list.api";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";
import { useToast } from "@/hooks/use-toast";
import TableActionMenu, {
  TableActionLink,
  TableActionButton,
} from "@/components/work-order-list/table-action-menu";
import type { TableActionMenuRef } from "@/components/work-order-list/table-action-menu";

export type ActionMenuProps = {
  item: WorkOrderListItem;
  userRole?: string | undefined;
  onRefetchAction: () => void;
};

export default function ActionMenu({
  item,
  userRole,
  onRefetchAction,
}: ActionMenuProps): JSX.Element {
  const isFieldman2 = userRole === "fieldman_2";
  const [isReprinting, setIsReprinting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const actionMenuRef = useRef<TableActionMenuRef>(null);
  const { toast } = useToast();

  const hasTravelAllowance = item.travel_allowance_amount > 0;
  const hasAdditionalAllowance = item.additional_travel_allowance_amount > 0;

  const handleSubmit = async (): Promise<void> => {
    setIsSubmitting(true);
    const res = await ongoingListApi.submitWorkOrder(item.id);
    setIsSubmitting(false);

    if (res.ok) {
      actionMenuRef.current?.closeMenu();
      toast.success("SPK berhasil diselesaikan");
      onRefetchAction();
    } else {
      toast.error(res.error.message || "Gagal menyelesaikan SPK");
    }
  };

  const handleReprintPrimary = async (): Promise<void> => {
    if (!item.primary_voucher_id) {
      toast.error("ID Voucher tidak ditemukan");
      return;
    }

    setIsReprinting(true);
    const res = await ongoingListApi.reprintPrimaryVoucher(item.primary_voucher_id);
    setIsReprinting(false);

    if (res.ok) {
      actionMenuRef.current?.closeMenu();
      window.open(res.data.print_url, "_blank");
    } else {
      toast.error(res.error.message || "Gagal mencetak ulang voucher");
    }
  };

  const handleReprintAdditional = async (): Promise<void> => {
    if (!item.additional_voucher_id) {
      toast.error("ID Voucher Tambahan tidak ditemukan");
      return;
    }

    setIsReprinting(true);
    const res = await ongoingListApi.reprintAdditionalVoucher(item.additional_voucher_id);
    setIsReprinting(false);

    if (res.ok) {
      actionMenuRef.current?.closeMenu();
      window.open(res.data.print_url, "_blank");
    } else {
      toast.error(res.error.message || "Gagal mencetak ulang voucher tambahan");
    }
  };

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

          <TableActionLink
            href={`/print/work-orders/${item.id}`}
            target="_blank"
            onClickAction={() => actionMenuRef.current?.closeMenu()}
            icon={<Printer size={14} />}
          >
            Reprint SPK
          </TableActionLink>

          {hasTravelAllowance && (
            <TableActionButton
              onClickAction={handleReprintPrimary}
              disabled={isReprinting}
              isLoading={isReprinting}
              icon={<Printer size={14} />}
              title={isReprinting ? "Sedang mencetak ulang voucher" : undefined}
            >
              Reprint Voucher UJ
            </TableActionButton>
          )}

          {hasAdditionalAllowance && (
            <TableActionButton
              onClickAction={handleReprintAdditional}
              disabled={isReprinting}
              isLoading={isReprinting}
              icon={<Printer size={14} />}
              title={isReprinting ? "Sedang mencetak ulang voucher tambahan" : undefined}
            >
              Print Voucher UJ Tambahan
            </TableActionButton>
          )}
        </>
      )}
    </TableActionMenu>
  );
}
