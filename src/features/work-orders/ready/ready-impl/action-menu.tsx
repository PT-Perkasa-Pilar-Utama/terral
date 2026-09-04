"use client";

import type { JSX } from "react";
import { useRef } from "react";
import { Edit2, FileText, Printer } from "lucide-react";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";
import TableActionMenu, {
  TableActionLink as DropdownLink,
} from "@/components/data-table/table-action-menu";
import type { TableActionMenuRef } from "@/components/data-table/table-action-menu";
import { TableLink } from "@/components/table";

export type ActionMenuProps = {
  item: WorkOrderListItem;
  userRole?: string | undefined;
};

export default function ActionMenu({ item, userRole }: ActionMenuProps): JSX.Element {
  const isFieldman1 = userRole === "fieldman_1";
  const isFieldman2 = userRole === "fieldman_2";
  const isSuperAdmin = userRole === "super_admin";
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
    </TableActionMenu>
  );
}
