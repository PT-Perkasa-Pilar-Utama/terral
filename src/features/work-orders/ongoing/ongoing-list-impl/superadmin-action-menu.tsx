"use client";

import type { JSX } from "react";
import { useRef } from "react";
import { FileText, Pencil, Banknote, Printer } from "lucide-react";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";

import TableActionMenu, {
  TableActionLink,
  TableActionButton,
} from "@/components/work-order-list/table-action-menu";
import type { TableActionMenuRef } from "@/components/work-order-list/table-action-menu";

type SuperAdminActionMenuProps = {
  item: WorkOrderListItem;
};

export default function SuperAdminActionMenu({ item }: SuperAdminActionMenuProps): JSX.Element {
  const menuRef = useRef<TableActionMenuRef>(null);

  const isVoucherRedeemed = item.primary_voucher_status === "redeemed";
  const hasAdditionalVoucher = item.additional_voucher_id != null;

  return (
    <TableActionMenu ref={menuRef}>
      <TableActionLink href={`/work-orders/${item.id}/detail`} icon={<FileText size={16} />}>
        View SPK
      </TableActionLink>

      <TableActionLink href={`/work-orders/${item.id}/edit`} icon={<Pencil size={16} />}>
        Edit SPK
      </TableActionLink>

      {isVoucherRedeemed && (
        <TableActionLink
          href={`/work-orders/${item.id}/add-allowance`}
          icon={<Banknote size={16} />}
        >
          Penambah UJ
        </TableActionLink>
      )}

      <TableActionButton
        icon={<Printer size={16} />}
        onClickAction={() => {
          menuRef.current?.closeMenu();
          window.open(`/print/spk/${item.id}`, "_blank");
        }}
      >
        Reprint SPK
      </TableActionButton>

      {!isVoucherRedeemed && (
        <TableActionButton
          icon={<Printer size={16} />}
          onClickAction={() => {
            menuRef.current?.closeMenu();
            window.open(`/print/voucher/${item.id}`, "_blank");
          }}
        >
          Reprint Voucher UJ
        </TableActionButton>
      )}

      {hasAdditionalVoucher && (
        <TableActionButton
          icon={<Printer size={16} />}
          onClickAction={() => {
            menuRef.current?.closeMenu();
            window.open(`/print/additional-voucher/${item.id}`, "_blank");
          }}
        >
          Print Voucher UJ Tambahan
        </TableActionButton>
      )}
    </TableActionMenu>
  );
}
