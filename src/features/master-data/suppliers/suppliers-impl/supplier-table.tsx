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
import { SelectCheckbox } from "@/components/data-table/select-checkbox";
import type { BulkSelection } from "@/hooks/use-bulk-selection";
import { SortHead } from "@/components/data-table/sort-head";
import type { TableSort } from "@/hooks/use-table-sort";
import TableActionMenu, { TableActionButton } from "@/components/data-table/table-action-menu";
import { Edit2, Trash2 } from "lucide-react";

import type { Supplier } from "@/modules/master-data/master-data.schema";

export type SupplierTableProps = {
  data: Supplier[];
  isLoading: boolean;
  selection: BulkSelection;
  sort: TableSort;
  onEditAction: (supplier: Supplier) => void;
  onDeleteAction: (supplier: Supplier) => void;
};

export default function SupplierTable({
  data,
  isLoading,
  selection,
  sort,
  onEditAction,
  onDeleteAction,
}: SupplierTableProps): JSX.Element {
  return (
    <div className="flex min-h-40 flex-col">
      <Table isSticky>
        <TableHeader isSticky>
          <TableRow>
            <TableHead className="w-10">
              <SelectCheckbox
                label="Pilih semua baris"
                checked={selection.allSelected}
                indeterminate={selection.someSelected}
                disabled={isLoading || data.length === 0}
                onChange={selection.toggleAll}
              />
            </TableHead>
            <SortHead sort={sort} column="code" startDirection="desc">
              Kode ID Pemasok
            </SortHead>
            <SortHead sort={sort} column="name">
              Nama Pemasok
            </SortHead>
            <TableHead>Kategori Pemasok</TableHead>
            <SortHead sort={sort} column="inisial">
              Inisial Pemasok
            </SortHead>
            <TableHead className="w-[80px]">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && <TableLoading colSpan={6} />}
          {!isLoading && data.length === 0 && (
            <TableEmpty colSpan={6} message="Tidak ada data pemasok" />
          )}
          {!isLoading &&
            data.length > 0 &&
            data.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="w-10">
                  <SelectCheckbox
                    label="Pilih baris"
                    checked={selection.isSelected(row.id)}
                    onChange={() => selection.toggleRow(row.id)}
                  />
                </TableCell>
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
                      Edit Pemasok
                    </TableActionButton>
                    <TableActionButton
                      icon={<Trash2 size={16} className="text-red-500" />}
                      onClickAction={() => onDeleteAction(row)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      Hapus Pemasok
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
