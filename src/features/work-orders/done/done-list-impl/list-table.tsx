import type { JSX } from "react";
import Link from "next/link";
import { formatDate } from "@/lib/utils";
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
} from "@/components/table";

export type ListTableProps = {
  data: WorkOrderListItem[];
  isLoading: boolean;
  userRole?: string | undefined;
};

export default function ListTable({ data, isLoading, userRole }: ListTableProps): JSX.Element {
  const renderTableBody = () => {
    if (isLoading) return <TableLoading colSpan={11} />;
    if (data.length === 0) return <TableEmpty colSpan={11} />;

    return data.map((item) => (
      <TableRow key={item.id}>
        <TableCell className="font-medium">
          <Link
            href={`/work-orders/${item.id}/detail`}
            className="text-blue-600 hover:underline hover:text-blue-800 transition-colors"
          >
            {item.display_number || item.work_order_number}
          </Link>
        </TableCell>
        <TableCell>{item.delivery_note_number}</TableCell>
        <TableCell>{item.customer?.name || "-"}</TableCell>
        <TableCell>
          {item.order_type === "trucking_material" ? "Trucking & Material" : "Trucking Only"}
        </TableCell>
        <TableCell className="text-right">{formatDate(item.order_date)}</TableCell>

        <TableCell className="text-right">
          {item.completion_date ? formatDate(item.completion_date) : "-"}
        </TableCell>

        <TableCell>{item.material?.name || "-"}</TableCell>

        <TableCell className="text-right">
          {item.created_at ? formatDate(item.created_at, false) : "-"}
        </TableCell>
        <TableCell className="text-right">
          {item.updated_at ? formatDate(item.updated_at, false) : "-"}
        </TableCell>
        <TableCell>{item.plate_number}</TableCell>
        <TableCell className="text-center">
          <ActionMenu item={item} userRole={userRole} />
        </TableCell>
      </TableRow>
    ));
  };

  return (
    <div className="pb-24">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>No. SPK</TableHead>
            <TableHead>No. Surat Jalan</TableHead>
            <TableHead>Nama Pelanggan</TableHead>
            <TableHead>Jenis Order</TableHead>
            <TableHead className="text-right">Tanggal Order</TableHead>

            <TableHead className="text-right">Tanggal Selesai</TableHead>
            <TableHead>Nama Material</TableHead>

            <TableHead className="text-right">Tanggal Dibuat</TableHead>
            <TableHead className="text-right">Tanggal Diperbarui</TableHead>
            <TableHead>Nopol</TableHead>
            <TableHead className="text-center">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>{renderTableBody()}</TableBody>
      </Table>
    </div>
  );
}
