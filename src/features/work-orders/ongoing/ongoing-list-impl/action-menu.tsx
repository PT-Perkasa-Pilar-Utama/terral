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
};

export default function ActionMenu({ item, userRole }: ActionMenuProps): JSX.Element {
  const isFieldman2 = userRole === "fieldman_2";
  const [isReprinting, setIsReprinting] = useState(false);
  const actionMenuRef = useRef<TableActionMenuRef>(null);
  const { toast } = useToast();

  const hasTravelAllowance = item.travel_allowance_amount > 0;
  const hasAdditionalAllowance = item.additional_travel_allowance_amount > 0;

  const handleReprintPrimary = async () => {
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

  const handleReprintAdditional = async () => {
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
          {/* Menu for Fieldman 2 */}
          <TableActionLink
            href={`/work-orders/${item.id}/detail`}
            onClick={() => actionMenuRef.current?.closeMenu()}
            icon={<FileText size={14} />}
          >
            Lihat SPK
          </TableActionLink>

          <TableActionLink
            href={`/work-orders/${item.id}/process`}
            onClick={() => actionMenuRef.current?.closeMenu()}
            icon={<CheckSquare size={14} />}
          >
            Selesai
          </TableActionLink>
        </>
      ) : (
        <>
          {/* Menu for Fieldman 1 / Super Admin */}
          <TableActionLink
            href={`/work-orders/${item.id}/edit`}
            onClick={() => actionMenuRef.current?.closeMenu()}
            icon={<Edit2 size={14} />}
          >
            Edit SPK
          </TableActionLink>

          <TableActionLink
            href={`/print/work-orders/${item.id}`}
            target="_blank"
            onClick={() => actionMenuRef.current?.closeMenu()}
            icon={<Printer size={14} />}
          >
            Reprint SPK
          </TableActionLink>

          {hasTravelAllowance && (
            <TableActionButton
              onClick={handleReprintPrimary}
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
              onClick={handleReprintAdditional}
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
