"use client";

import type { JSX } from "react";
import { useRef, useState } from "react";
import { Edit2, FileText, Printer } from "lucide-react";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";
import { ongoingListApi } from "@/features/work-orders/ongoing/ongoing-list.api";
import { useToast } from "@/hooks/use-toast";
import TableActionMenu, {
  TableActionLink as DropdownLink,
  TableActionButton,
} from "@/components/data-table/table-action-menu";
import type { TableActionMenuRef } from "@/components/data-table/table-action-menu";
import { TableLink } from "@/components/table";

export type ActionMenuProps = {
  item: WorkOrderListItem;
  userRole?: string | undefined;
};

export default function ActionMenu({ item, userRole }: ActionMenuProps): JSX.Element | null {
  const isFieldman2 = userRole === "fieldman_2";
  const isSuperAdmin = userRole === "super_admin";
  const actionMenuRef = useRef<TableActionMenuRef>(null);

  const [isReprintingPrimary, setIsReprintingPrimary] = useState(false);
  const [isReprintingAdditional, setIsReprintingAdditional] = useState(false);
  const { toast } = useToast();

  const hasTravelAllowance = item.travel_allowance_amount > 0;
  const hasAdditionalAllowance = item.additional_travel_allowance_amount > 0;
  const isPrimaryVoucherRedeemed = item.primary_voucher_status === "redeemed";
  const hasPrimaryVoucherWithKnownStatus =
    item.primary_voucher_id !== null && item.primary_voucher_status !== null;
  const isAdditionalVoucherRedeemed = item.additional_voucher_status === "redeemed";
  const hasAdditionalVoucherWithKnownStatus =
    item.additional_voucher_id !== null && item.additional_voucher_status !== null;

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

  if (isFieldman2) {
    return <TableLink href={`/work-orders/${item.id}/process`}>Proses SPK</TableLink>;
  }

  return (
    <TableActionMenu ref={actionMenuRef}>
      <DropdownLink
        href={`/work-orders/${item.id}/detail`}
        onClickAction={() => actionMenuRef.current?.closeMenu()}
        icon={<FileText size={14} />}
      >
        Detail SPK
      </DropdownLink>

      {isSuperAdmin && (
        <DropdownLink
          href={`/work-orders/${item.id}/edit`}
          onClickAction={() => actionMenuRef.current?.closeMenu()}
          icon={<Edit2 size={14} />}
        >
          Edit SPK
        </DropdownLink>
      )}

      <DropdownLink
        href={`/print/work-orders/${item.id}`}
        target="_blank"
        onClickAction={() => actionMenuRef.current?.closeMenu()}
        icon={<Printer size={14} />}
      >
        Reprint SPK
      </DropdownLink>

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
    </TableActionMenu>
  );
}
