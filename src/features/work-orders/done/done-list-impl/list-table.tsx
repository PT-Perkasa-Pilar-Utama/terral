import type { JSX } from "react";
import { formatDateTime } from "@/lib/utils";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";
import ActionMenu from "./action-menu";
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
};

export default function ListTable({ data, isLoading, userRole }: ListTableProps): JSX.Element {
  const renderTableBody = () => {
    if (isLoading) return <TableLoading colSpan={10} />;
    if (data.length === 0) return <TableEmpty colSpan={10} />;

    return data.map((item) => (
      <TableRow key={item.id}>
        <TableCell className="font-medium">
          <TableLink href={`/work-orders/${item.id}/detail`}>
            {item.display_number || item.work_order_number}
          </TableLink>
        </TableCell>
        <TableCell>{item.delivery_note_number}</TableCell>
        <TableCell>{item.customer?.name || "-"}</TableCell>
        <TableCell>{item.plate_number}</TableCell>
        <TableCell>{item.driver?.name || "-"}</TableCell>
        <TableCell>{formatDateTime(item.order_date)}</TableCell>
        <TableCell>{formatDateTime(item.submitted_at)}</TableCell>
        <TableCell>{formatDateTime(item.completed_at)}</TableCell>
        <TableCell>{formatDateTime(item.updated_at)}</TableCell>
        <TableCell className="text-center">
          <ActionMenu item={item} userRole={userRole} />
        </TableCell>
      </TableRow>
    ));
  };

  return (
    <Table isSticky>
      <TableHeader isSticky>
        <TableRow>
          <TableHead>No. SPK</TableHead>
          <TableHead>No. Surat Jalan</TableHead>
          <TableHead>Nama Pelanggan</TableHead>
          <TableHead>Nopol</TableHead>
          <TableHead>Sopir</TableHead>
          <TableHead>Tanggal SPK</TableHead>
          <TableHead>Tanggal Selesai</TableHead>
          <TableHead>Tanggal Selesai Input</TableHead>
          <TableHead>Tanggal Diperbarui</TableHead>
          <TableHead className="text-center">Action</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>{renderTableBody()}</TableBody>
    </Table>
  );
}
