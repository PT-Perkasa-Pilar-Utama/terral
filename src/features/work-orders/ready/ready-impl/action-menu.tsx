"use client";

import type { JSX } from "react";
import { useRef, useState } from "react";
import { FileText, Printer } from "lucide-react";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";
import TableActionMenu, {
  TableActionLink as DropdownLink,
  TableActionButton as DropdownButton,
} from "@/components/work-order-list/table-action-menu";
import type { TableActionMenuRef } from "@/components/work-order-list/table-action-menu";
import { TableLink } from "@/components/table";
import { useToast } from "@/hooks/use-toast";
import { readyListApi } from "../ready-list.api";

export type ActionMenuProps = {
  item: WorkOrderListItem;
  userRole?: string | undefined;
};

export default function ActionMenu({ item, userRole }: ActionMenuProps): JSX.Element {
  const isFieldman1 = userRole === "fieldman_1";
  const isFieldman2 = userRole === "fieldman_2";
  const actionMenuRef = useRef<TableActionMenuRef>(null);
  const [isReprinting, setIsReprinting] = useState(false);
  const { toast } = useToast();

  const handleReprintPrimary = async (): Promise<void> => {
    if (!item.primary_voucher_id) {
      toast.error("ID Voucher tidak ditemukan");
      return;
    }

    setIsReprinting(true);
    const res = await readyListApi.reprintPrimaryVoucher(item.primary_voucher_id);
    setIsReprinting(false);

    if (res.ok) {
      actionMenuRef.current?.closeMenu();
      window.open(res.data.print_url, "_blank");
    } else {
      toast.error(res.error.message || "Gagal mencetak ulang voucher");
    }
  };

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

      {item.travel_allowance_amount > 0 && (
        <DropdownButton
          onClickAction={handleReprintPrimary}
          disabled={isReprinting}
          isLoading={isReprinting}
          icon={<Printer size={14} />}
          title={isReprinting ? "Sedang mencetak ulang voucher" : undefined}
        >
          Reprint Voucher UJ
        </DropdownButton>
      )}
    </TableActionMenu>
  );
}
