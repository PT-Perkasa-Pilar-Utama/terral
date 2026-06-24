import type { JSX } from "react";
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

import type { MaterialRow } from "@/features/materials/materials-impl/types";

export type MaterialsTableProps = {
  data: MaterialRow[];
  isLoading: boolean;
  onEditAction: (item: MaterialRow) => void;
  onDeleteAction: (item: MaterialRow) => void;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  onSortAction?: (column: string) => void;
};

export default function MaterialsTable({
  data,
  isLoading,
  onEditAction,
  onDeleteAction,
  sortBy,
  sortOrder,
  onSortAction,
}: MaterialsTableProps): JSX.Element {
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
              Kode
            </TableSortHead>
            <TableSortHead
              isActive={sortBy === "name"}
              sortOrder={sortOrder}
              onSort={() => onSortAction?.("name")}
            >
              Nama Barang/Jasa
            </TableSortHead>
            <TableSortHead
              isActive={sortBy === "category"}
              sortOrder={sortOrder}
              onSort={() => onSortAction?.("category")}
            >
              Kategori
            </TableSortHead>
            <TableSortHead
              isActive={sortBy === "default_unit"}
              sortOrder={sortOrder}
              onSort={() => onSortAction?.("default_unit")}
            >
              Unit Default
            </TableSortHead>
            <TableHead className="w-[80px]">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && <TableLoading colSpan={5} />}
          {!isLoading && data.length === 0 && (
            <TableEmpty colSpan={5} message="Tidak ada data Barang dan Jasa" />
          )}
          {!isLoading &&
            data.length > 0 &&
            data.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="font-medium text-gray-900">{row.code}</TableCell>
                <TableCell>{row.name}</TableCell>
                <TableCell>{row.category}</TableCell>
                <TableCell>{row.default_unit}</TableCell>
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
