import type { JSX } from "react";
import type { Customer } from "@/modules/master-data/master-data.schema";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableSortHead,
  TableCell,
  TableLoading,
  TableEmpty,
} from "@/components/table";
import TableActionMenu, { TableActionButton } from "@/components/work-order-list/table-action-menu";
import { Edit2, Trash2 } from "lucide-react";

export type CustomerRow = Customer & {
  inisial?: string;
  category?: string;
};

export type CustomerTableProps = {
  data: CustomerRow[];
  isLoading: boolean;
  onEditAction: (customer: CustomerRow) => void;
  onDeleteAction: (customer: CustomerRow) => void;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  onSortAction?: (column: string) => void;
};

export default function CustomerTable({
  data,
  isLoading,
  onEditAction,
  onDeleteAction,
  sortBy,
  sortOrder,
  onSortAction,
}: CustomerTableProps): JSX.Element {
  return (
    <div className="mb-6">
      <Table>
        <TableHeader>
          <TableRow>
            <TableSortHead
              isActive={sortBy === "code"}
              sortOrder={sortOrder}
              onSort={() => onSortAction?.("code")}
            >
              Kode ID Pelanggan
            </TableSortHead>
            <TableSortHead
              isActive={sortBy === "name"}
              sortOrder={sortOrder}
              onSort={() => onSortAction?.("name")}
            >
              Nama Pelanggan
            </TableSortHead>
            <TableSortHead
              isActive={sortBy === "category"}
              sortOrder={sortOrder}
              onSort={() => onSortAction?.("category")}
            >
              Kategori Pelanggan
            </TableSortHead>
            <TableSortHead
              isActive={sortBy === "inisial"}
              sortOrder={sortOrder}
              onSort={() => onSortAction?.("inisial")}
            >
              Inisial Pelanggan
            </TableSortHead>
            <TableHead className="w-[80px]">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && <TableLoading colSpan={5} />}
          {!isLoading && data.length === 0 && (
            <TableEmpty colSpan={5} message="Tidak ada data pelanggan" />
          )}
          {!isLoading &&
            data.length > 0 &&
            data.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="font-medium text-gray-900">{row.code}</TableCell>
                <TableCell>{row.name}</TableCell>
                <TableCell>{row.category}</TableCell>
                <TableCell>{row.inisial}</TableCell>
                <TableCell>
                  <TableActionMenu>
                    <TableActionButton
                      icon={<Edit2 size={16} />}
                      onClickAction={() => onEditAction(row)}
                    >
                      Edit
                    </TableActionButton>
                    <TableActionButton
                      icon={<Trash2 size={16} className="text-red-500" />}
                      onClickAction={() => onDeleteAction(row)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      Hapus
                    </TableActionButton>
                  </TableActionMenu>
                </TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>
    </div>
  );
}
