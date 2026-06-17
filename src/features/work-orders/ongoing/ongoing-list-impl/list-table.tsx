import type { JSX } from "react";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";
import ActionMenu from "./action-menu";
import SuperAdminActionMenu from "./superadmin-action-menu";
import { formatDate } from "@/lib/utils";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableLoading,
  TableEmpty,
  TableLink,
} from "@/components/table";

export type ListTableProps = {
  data: WorkOrderListItem[];
  isLoading: boolean;
  userRole?: string | undefined;
  onRefetchAction: () => void;
};

export default function ListTable({
  data,
  isLoading,
  userRole,
  onRefetchAction,
}: ListTableProps): JSX.Element {
  const renderTableBody = (): JSX.Element | JSX.Element[] => {
    if (isLoading) return <TableLoading colSpan={9} />;
    if (data.length === 0) return <TableEmpty colSpan={9} />;

    return data.map((item) => (
      <TableRow key={item.id}>
        <TableCell>
          {userRole === "fieldman_2" || userRole === "super_admin" ? (
            <TableLink href={`/work-orders/${item.id}/detail`}>
              {item.display_number || item.work_order_number}
            </TableLink>
          ) : (
            item.display_number || item.work_order_number
          )}
        </TableCell>
        <TableCell>{item.delivery_note_number}</TableCell>
        <TableCell>{item.customer?.name || "-"}</TableCell>
        <TableCell>
          {item.order_type === "trucking_material" ? "Trucking & Material" : "Trucking Only"}
        </TableCell>
        <TableCell>{formatDate(item.order_date)}</TableCell>
        <TableCell>{item.plate_number}</TableCell>
        <TableCell>{formatDate(item.created_at, false)}</TableCell>
        <TableCell>{item.updated_at ? formatDate(item.updated_at, false) : "-"}</TableCell>
        <TableCell className="text-center relative overflow-visible">
          {userRole === "super_admin" ? (
            <SuperAdminActionMenu item={item} />
          ) : (
            <ActionMenu item={item} userRole={userRole} onRefetchAction={onRefetchAction} />
          )}
        </TableCell>
      </TableRow>
    ));
  };

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>No. SPK</TableHead>
          <TableHead>No. Surat Jalan</TableHead>
          <TableHead>Nama Pelanggan</TableHead>
          <TableHead>Jenis Order</TableHead>
          <TableHead>Tanggal Order</TableHead>
          <TableHead>Nopol</TableHead>
          <TableHead>Tanggal Dibuat</TableHead>
          <TableHead>Tanggal Diperbarui</TableHead>
          <TableHead className="text-center">Action</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>{renderTableBody()}</TableBody>
    </Table>
  );
}
