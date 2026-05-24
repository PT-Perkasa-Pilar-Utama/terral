import type { JSX } from "react";
import Link from "next/link";
import { formatDate } from "@/lib/utils";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";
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
    if (isLoading) return <TableLoading colSpan={9} />;
    if (data.length === 0) return <TableEmpty colSpan={9} />;

    return data.map((item) => {
      const isFieldman2 = userRole === "fieldman_2";
      const actionLabel = isFieldman2 ? "Proses SPK" : "Lihat SPK";
      const actionHref = isFieldman2
        ? `/work-orders/${item.id}/process`
        : `/work-orders/${item.id}/detail`;

      return (
        <TableRow key={item.id}>
          <TableCell>
            <Link
              href={actionHref}
              className="text-blue-600 hover:underline hover:text-blue-800 transition-colors"
            >
              {item.work_order_number}{" "}
            </Link>
          </TableCell>
          <TableCell>{item.delivery_note_number}</TableCell>
          <TableCell>{item.customer?.name || "-"}</TableCell>
          <TableCell>
            {item.order_type === "trucking_material" ? "Trucking & Material" : "Trucking Only"}
          </TableCell>
          <TableCell className="text-right">{formatDate(item.order_date)}</TableCell>
          <TableCell>{item.plate_number}</TableCell>
          <TableCell className="text-right">{formatDate(item.created_at, false)}</TableCell>
          <TableCell className="text-right">{formatDate(item.updated_at, false)}</TableCell>
          <TableCell className="text-center font-medium">
            <Link
              href={actionHref}
              className="text-blue-600 hover:underline hover:text-blue-800 transition-colors"
            >
              {actionLabel}
            </Link>
          </TableCell>
        </TableRow>
      );
    });
  };

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>No. SPK</TableHead>
          <TableHead>No. Surat Jalan</TableHead>
          <TableHead>Nama Pelanggan</TableHead>
          <TableHead>Jenis Order</TableHead>
          <TableHead className="text-right">Tanggal Order</TableHead>
          <TableHead>Nopol</TableHead>
          <TableHead className="text-right">Tanggal Dibuat</TableHead>
          <TableHead className="text-right">Tanggal Diperbarui</TableHead>
          <TableHead className="text-center">Action</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>{renderTableBody()}</TableBody>
    </Table>
  );
}
