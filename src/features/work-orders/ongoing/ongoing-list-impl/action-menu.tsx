"use client";

import type { JSX } from "react";
import { useState, useRef } from "react";
import { Edit2, Printer, FileText, CheckSquare, Banknote } from "lucide-react";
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
  const isSuperAdmin = userRole === "super_admin";
  const isFieldman1 = !isFieldman2 && !isSuperAdmin;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReprinting, setIsReprinting] = useState(false);
  const actionMenuRef = useRef<TableActionMenuRef>(null);
  const { toast } = useToast();

  const hasTravelAllowance = item.travel_allowance_amount > 0;
  const hasAdditionalAllowance = item.additional_travel_allowance_amount > 0;
  const isPrimaryVoucherRedeemed = item.primary_voucher_status === "redeemed";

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
    if (!item.primary_voucher_id) return;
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
    if (!item.additional_voucher_id) return;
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
      {isFieldman2 && (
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
      )}

      {isSuperAdmin && (
        <>
          <TableActionLink
            href={`/work-orders/${item.id}/detail`}
            onClickAction={() => actionMenuRef.current?.closeMenu()}
            icon={<FileText size={14} />}
          >
            Detail SPK
          </TableActionLink>

          <TableActionLink
            href={`/work-orders/${item.id}/edit`}
            onClickAction={() => actionMenuRef.current?.closeMenu()}
            icon={<Edit2 size={14} />}
          >
            Edit SPK
          </TableActionLink>

          {isPrimaryVoucherRedeemed && (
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

          {item.primary_voucher_id && !isPrimaryVoucherRedeemed && (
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

          {item.additional_voucher_id && (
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

      {isFieldman1 && (
        <>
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

          {hasTravelAllowance && item.primary_voucher_id && (
            <TableActionLink
              href={`/print/vouchers/${item.primary_voucher_id}`}
              target="_blank"
              onClickAction={() => actionMenuRef.current?.closeMenu()}
              icon={<Printer size={14} />}
            >
              Reprint Voucher UJ
            </TableActionLink>
          )}

          {hasAdditionalAllowance && item.additional_voucher_id && (
            <TableActionLink
              href={`/print/additional-vouchers/${item.additional_voucher_id}`}
              target="_blank"
              onClickAction={() => actionMenuRef.current?.closeMenu()}
              icon={<Printer size={14} />}
            >
              Print Voucher UJ Tambahan
            </TableActionLink>
          )}
        </>
      )}
    </TableActionMenu>
  );
}
