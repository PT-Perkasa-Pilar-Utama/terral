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

import type { Vehicle } from "@/modules/master-data/master-data.schema";

export type VehicleTableProps = {
  data: Vehicle[];
  isLoading: boolean;
  onEditAction: (vehicle: Vehicle) => void;
  onDeleteAction: (vehicle: Vehicle) => void;
};

export default function VehicleTable({
  data,
  isLoading,
  onEditAction,
  onDeleteAction,
}: VehicleTableProps): JSX.Element {
  return (
    <div className="mb-6 flex min-h-40 flex-col">
      <Table isSticky>
        <TableHeader isSticky>
          <TableRow>
            <TableHead>Nopol Kendaraan</TableHead>
            <TableHead>P (CM)</TableHead>
            <TableHead>L (CM)</TableHead>
            <TableHead>T (CM)</TableHead>
            <TableHead>Volume (M3)</TableHead>
            <TableHead>Jenis Kendaraan</TableHead>
            <TableHead>Kategori Kendaraan</TableHead>
            <TableHead>Nama Pemasok Kendaraan</TableHead>
            <TableHead className="w-[80px]">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && <TableLoading colSpan={9} />}
          {!isLoading && data.length === 0 && (
            <TableEmpty colSpan={9} message="Tidak ada data kendaraan" />
          )}
          {!isLoading &&
            data.length > 0 &&
            data.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="font-medium text-gray-900">{row.plate_number}</TableCell>
                <TableCell>{row.length_cm || "-"}</TableCell>
                <TableCell>{row.width_cm || "-"}</TableCell>
                <TableCell>{row.height_cm || "-"}</TableCell>
                <TableCell>{row.volume_m3 ? row.volume_m3.toFixed(2) : "-"}</TableCell>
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
