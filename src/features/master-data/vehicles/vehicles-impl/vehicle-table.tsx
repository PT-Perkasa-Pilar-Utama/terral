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

import type { Vehicle } from "@/modules/master-data/master-data.schema";

export type VehicleTableProps = {
  data: Vehicle[];
  isLoading: boolean;
  selection: BulkSelection;
  sort: TableSort;
  onEditAction: (vehicle: Vehicle) => void;
  onDeleteAction: (vehicle: Vehicle) => void;
};

export default function VehicleTable({
  data,
  isLoading,
  selection,
  sort,
  onEditAction,
  onDeleteAction,
}: VehicleTableProps): JSX.Element {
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
            <SortHead sort={sort} column="plate_number" startDirection="desc">
              Nopol Kendaraan
            </SortHead>
            <TableHead>P (CM)</TableHead>
            <TableHead>L (CM)</TableHead>
            <TableHead>T (CM)</TableHead>
            <SortHead sort={sort} column="volume">
              Volume (M3)
            </SortHead>
            <TableHead>Jenis Kendaraan</TableHead>
            <TableHead>Kategori Kendaraan</TableHead>
            <TableHead>Nama Pemasok Kendaraan</TableHead>
            <TableHead className="w-[80px]">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && <TableLoading colSpan={10} />}
          {!isLoading && data.length === 0 && (
            <TableEmpty colSpan={10} message="Tidak ada data kendaraan" />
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
                <TableCell className="font-medium text-gray-900">{row.plate_number}</TableCell>
                <TableCell>{row.length_cm != null ? row.length_cm : "-"}</TableCell>
                <TableCell>{row.width_cm != null ? row.width_cm : "-"}</TableCell>
                <TableCell>{row.height_cm != null ? row.height_cm : "-"}</TableCell>
                <TableCell>{row.volume_m3 != null ? row.volume_m3.toFixed(2) : "-"}</TableCell>
                <TableCell>{row.vehicle_category}</TableCell>
                <TableCell>{row.vehicle_type === "internal" ? "Internal" : "External"}</TableCell>
                <TableCell>{row.supplier_name || "-"}</TableCell>
                <TableCell>
                  <TableActionMenu>
                    <TableActionButton
                      icon={<Edit2 size={16} />}
                      onClickAction={() => onEditAction(row)}
                    >
                      Edit Kendaraan
                    </TableActionButton>
                    <TableActionButton
                      icon={<Trash2 size={16} className="text-red-500" />}
                      onClickAction={() => onDeleteAction(row)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      Hapus Kendaraan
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
