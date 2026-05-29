"use client";

import type { JSX } from "react";
import { useRef } from "react";
import Link from "next/link";
import { Edit2, FileText } from "lucide-react";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";
import TableActionMenu, { TableActionLink } from "@/components/work-order-list/table-action-menu";
import type { TableActionMenuRef } from "@/components/work-order-list/table-action-menu";

export type ActionMenuProps = {
  item: WorkOrderListItem;
  userRole?: string | undefined;
};

export default function ActionMenu({ item, userRole }: ActionMenuProps): JSX.Element {
  const isFieldman1 = userRole === "fieldman_1";
  const actionMenuRef = useRef<TableActionMenuRef>(null);

  if (isFieldman1) {
    return (
      <Link
        href={`/work-orders/${item.id}/detail`}
        className="text-blue-600 hover:underline hover:text-blue-800 transition-colors font-medium"
      >
        View SPK
      </Link>
    );
  }

  return (
    <TableActionMenu ref={actionMenuRef}>
      <TableActionLink
        href={`/work-orders/${item.id}/detail`}
        onClick={() => actionMenuRef.current?.closeMenu()}
        icon={<FileText size={14} />}
      >
        View SPK
      </TableActionLink>

      <TableActionLink
        href={`/work-orders/${item.id}/edit`}
        onClick={() => actionMenuRef.current?.closeMenu()}
        icon={<Edit2 size={14} />}
      >
        Edit SPK
      </TableActionLink>
    </TableActionMenu>
  );
}
