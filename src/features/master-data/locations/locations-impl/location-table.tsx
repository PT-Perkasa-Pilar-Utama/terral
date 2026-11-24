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

import type { Location } from "@/modules/master-data/master-data.schema";

export type LocationTableProps = {
  data: Location[];
  isLoading: boolean;
  selection: BulkSelection;
  sort: TableSort;
  onEditAction: (location: Location) => void;
  onDeleteAction: (location: Location) => void;
};

export default function LocationTable({
  data,
  isLoading,
  selection,
  sort,
  onEditAction,
  onDeleteAction,
}: LocationTableProps): JSX.Element {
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
              Kode Lokasi
            </SortHead>
            <SortHead sort={sort} column="name">
              Lokasi Asal dan Tujuan
            </SortHead>
            <TableHead className="w-[80px]">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && <TableLoading colSpan={4} />}
          {!isLoading && data.length === 0 && (
            <TableEmpty colSpan={4} message="Tidak ada data lokasi" />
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
                <TableCell>
                  <TableActionMenu>
                    <TableActionButton
                      icon={<Edit2 size={16} />}
                      onClickAction={() => onEditAction(row)}
                    >
                      Edit Lokasi
                    </TableActionButton>
                    <TableActionButton
                      icon={<Trash2 size={16} className="text-red-500" />}
                      onClickAction={() => onDeleteAction(row)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      Hapus Lokasi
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
