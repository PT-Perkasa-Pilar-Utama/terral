import type { JSX } from "react";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";
import ActionMenu from "./action-menu";
import { formatDateTime } from "@/lib/utils";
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
import { SortHead } from "@/components/data-table/sort-head";
import type { TableSort } from "@/hooks/use-table-sort";

export type ListTableProps = {
  data: WorkOrderListItem[];
  isLoading: boolean;
  userRole?: string | undefined;
  sort: TableSort;
  onRefetchAction: () => void;
};

export default function ListTable({
  data,
  isLoading,
  userRole,
  sort,
  onRefetchAction,
}: ListTableProps): JSX.Element {
  const renderTableBody = (): JSX.Element | JSX.Element[] => {
    if (isLoading) return <TableLoading colSpan={9} />;
    if (data.length === 0) return <TableEmpty colSpan={9} />;

    return data.map((item) => (
      <TableRow key={item.id}>
        <TableCell>
          {userRole === "fieldman_1" || userRole === "fieldman_2" || userRole === "super_admin" ? (
            <TableLink href={`/work-orders/${item.id}/detail`}>{item.work_order_number}</TableLink>
          ) : (
            item.work_order_number
          )}
        </TableCell>
        <TableCell>{item.delivery_note_number}</TableCell>
        <TableCell>{item.customer?.name || "-"}</TableCell>
        <TableCell>{item.plate_number}</TableCell>
        <TableCell>{item.driver?.name || "-"}</TableCell>
        <TableCell>{item.destination_location?.name || "-"}</TableCell>
        <TableCell>{formatDateTime(item.order_date)}</TableCell>
        <TableCell>{formatDateTime(item.updated_at)}</TableCell>
        <TableCell className="text-center relative overflow-visible">
          <ActionMenu item={item} userRole={userRole} onRefetchAction={onRefetchAction} />
        </TableCell>
      </TableRow>
    ));
  };

  return (
    <Table isSticky>
      <TableHeader isSticky>
        <TableRow>
          <SortHead sort={sort} column="work_order_number">
            No. SPK
          </SortHead>
          <TableHead>No. Surat Jalan</TableHead>
          <TableHead>Nama Pelanggan</TableHead>
          <TableHead>Nopol</TableHead>
          <TableHead>Sopir</TableHead>
          <TableHead>Lokasi Tujuan</TableHead>
          <SortHead sort={sort} column="order_date">
            Tanggal SPK
          </SortHead>
          <TableHead>Tanggal Diperbarui</TableHead>
          <TableHead className="text-center">Action</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>{renderTableBody()}</TableBody>
    </Table>
  );
}
