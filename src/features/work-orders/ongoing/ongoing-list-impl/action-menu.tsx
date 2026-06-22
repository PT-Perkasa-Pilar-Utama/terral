"use client";

import type { JSX } from "react";
import { useState, useRef } from "react";
import { Edit2, Printer, FileText, CheckSquare, Pencil, Banknote } from "lucide-react";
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReprinting, setIsReprinting] = useState(false);
  const actionMenuRef = useRef<TableActionMenuRef>(null);
  const { toast } = useToast();

  const isPrimaryVoucherRedeemed = item.primary_voucher_status === "redeemed";
  const hasPrimaryVoucher =
    item.primary_voucher_id !== null && item.primary_voucher_id !== undefined;
  const hasAdditionalVoucher =
    item.additional_voucher_id !== null && item.additional_voucher_id !== undefined;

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
      {/* --- MENU UNTUK FIELDMAN 2 --- */}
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

      {/* --- MENU UNTUK SUPER ADMIN --- */}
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
            icon={<Pencil size={14} />}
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

          {isPrimaryVoucherRedeemed && (
            <TableActionLink
              href={`/work-orders/${item.id}/add-allowance`}
              onClickAction={() => actionMenuRef.current?.closeMenu()}
              icon={<Banknote size={14} />}
            >
              Penambah UJ
            </TableActionLink>
          )}

          {hasPrimaryVoucher && !isPrimaryVoucherRedeemed && (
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

          {hasAdditionalVoucher && (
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

      {/* --- MENU UNTUK FIELDMAN 1 (Atau Role Lainnya) --- */}
      {!isFieldman2 && !isSuperAdmin && (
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

          {hasPrimaryVoucher && !isPrimaryVoucherRedeemed && (
            <TableActionLink
              href={`/print/vouchers/${item.primary_voucher_id}`}
              target="_blank"
              onClickAction={() => actionMenuRef.current?.closeMenu()}
              icon={<Printer size={14} />}
            >
              Reprint Voucher UJ
            </TableActionLink>
          )}

          {hasAdditionalVoucher && (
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
