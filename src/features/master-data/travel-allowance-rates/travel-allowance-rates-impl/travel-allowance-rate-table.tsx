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
import TableActionMenu, { TableActionButton } from "@/components/data-table/table-action-menu";
import { Edit2, Trash2 } from "lucide-react";

import type { TravelAllowanceRate } from "@/modules/master-data/master-data.schema";

export type TravelAllowanceRateTableProps = {
  data: TravelAllowanceRate[];
  isLoading: boolean;
  selection: BulkSelection;
  onEditAction: (rate: TravelAllowanceRate) => void;
  onDeleteAction: (rate: TravelAllowanceRate) => void;
};

export default function TravelAllowanceRateTable({
  data,
  isLoading,
  selection,
  onEditAction,
  onDeleteAction,
}: TravelAllowanceRateTableProps): JSX.Element {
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
            <TableHead>Lokasi Asal</TableHead>
            <TableHead>Lokasi Tujuan</TableHead>
            <TableHead>Kategori Kendaraan</TableHead>
            <TableHead>Uang Jalan</TableHead>
            <TableHead className="w-[80px]">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && <TableLoading colSpan={6} />}
          {!isLoading && data.length === 0 && (
            <TableEmpty colSpan={6} message="Tidak ada data uang jalan" />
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
                <TableCell className="font-medium text-gray-900">
                  {row.origin_location.name}
                </TableCell>
                <TableCell className="font-medium text-gray-900">
                  {row.destination_location.name}
                </TableCell>
                <TableCell>{row.vehicle_category}</TableCell>
                <TableCell>Rp {Number(row.amount).toLocaleString("id-ID")}</TableCell>
                <TableCell>
                  <TableActionMenu>
                    <TableActionButton
                      icon={<Edit2 size={16} />}
                      onClickAction={() => onEditAction(row)}
                    >
                      Edit Uang Jalan
                    </TableActionButton>
                    <TableActionButton
                      icon={<Trash2 size={16} className="text-red-500" />}
                      onClickAction={() => onDeleteAction(row)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      Hapus Uang Jalan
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
