"use client";

import type { JSX } from "react";
import { useRef } from "react";
import { FileText, Printer } from "lucide-react";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";
import TableActionMenu, {
  TableActionLink as DropdownLink,
} from "@/components/work-order-list/table-action-menu";
import type { TableActionMenuRef } from "@/components/work-order-list/table-action-menu";
import { TableLink } from "@/components/table";

export type ActionMenuProps = {
  item: WorkOrderListItem;
  userRole?: string | undefined;
};

export default function ActionMenu({ item, userRole }: ActionMenuProps): JSX.Element {
  const isFieldman1 = userRole === "fieldman_1";
  const isFieldman2 = userRole === "fieldman_2";
  const actionMenuRef = useRef<TableActionMenuRef>(null);

  if (isFieldman1) {
    return <TableLink href={`/work-orders/${item.id}/detail`}>Detail SPK</TableLink>;
  }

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

      <DropdownLink
        href={`/print/work-orders/${item.id}`}
        target="_blank"
        onClickAction={() => actionMenuRef.current?.closeMenu()}
        icon={<Printer size={14} />}
      >
        Reprint SPK
      </DropdownLink>

      {item.travel_allowance_amount > 0 && item.primary_voucher_id && (
        <DropdownLink
          href={`/print/vouchers/${item.primary_voucher_id}`}
          target="_blank"
          onClickAction={() => actionMenuRef.current?.closeMenu()}
          icon={<Printer size={14} />}
        >
          Reprint Voucher UJ
        </DropdownLink>
      )}
    </TableActionMenu>
  );
}
