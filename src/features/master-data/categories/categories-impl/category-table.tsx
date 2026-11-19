import type { JSX } from "react";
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
import TableActionMenu, { TableActionButton } from "@/components/data-table/table-action-menu";
import { Edit2, Trash2 } from "lucide-react";

import type { Category } from "@/modules/master-data/master-data.schema";
import { CATEGORY_TYPE_LABELS } from "@terral/shared";

export type CategoryTableProps = {
  data: Category[];
  isLoading: boolean;
  onEditAction: (category: Category) => void;
  onDeleteAction: (category: Category) => void;
};

export default function CategoryTable({
  data,
  isLoading,
  onEditAction,
  onDeleteAction,
}: CategoryTableProps): JSX.Element {
  return (
    <div className="mb-6 flex min-h-40 flex-col">
      <Table isSticky>
        <TableHeader isSticky>
          <TableRow>
            <TableHead>Jenis Kategori</TableHead>
            <TableHead>Nama Kategori</TableHead>
            <TableHead className="w-[80px]">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && <TableLoading colSpan={3} />}
          {!isLoading && data.length === 0 && (
            <TableEmpty colSpan={3} message="Tidak ada data kategori" />
          )}
          {!isLoading &&
            data.length > 0 &&
            data.map((row) => (
              <TableRow key={row.id}>
                <TableCell>{CATEGORY_TYPE_LABELS[row.type] || row.type}</TableCell>
                <TableCell className="font-medium text-gray-900">{row.name}</TableCell>
                <TableCell>
                  <TableActionMenu>
                    <TableActionButton
                      icon={<Edit2 size={16} />}
                      onClickAction={() => onEditAction(row)}
                    >
                      Edit Kategori
                    </TableActionButton>
                    <TableActionButton
                      icon={<Trash2 size={16} className="text-red-500" />}
                      onClickAction={() => onDeleteAction(row)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      Hapus Kategori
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
