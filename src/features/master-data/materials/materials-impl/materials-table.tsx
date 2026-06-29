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

import type { Material } from "@/modules/master-data/master-data.schema";

export type MaterialTableProps = {
  data: Material[];
  isLoading: boolean;
  onEditAction: (material: Material) => void;
  onDeleteAction: (material: Material) => void;
};

export default function MaterialTable({
  data,
  isLoading,
  onEditAction,
  onDeleteAction,
}: MaterialTableProps): JSX.Element {
  return (
    <div className="mb-6">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Kode ID Barang</TableHead>
            <TableHead>Nama Barang dan Jasa</TableHead>
            <TableHead>Kategori Barang Jasa</TableHead>
            <TableHead>Satuan</TableHead>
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
                <TableCell className="uppercase">{row.default_unit}</TableCell>
                <TableCell>
                  <TableActionMenu>
                    <TableActionButton
                      icon={<Edit2 size={16} />}
                      onClickAction={() => onEditAction(row)}
                    >
                      Edit Barang Jasa
                    </TableActionButton>
                    <TableActionButton
                      icon={<Trash2 size={16} className="text-red-500" />}
                      onClickAction={() => onDeleteAction(row)}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      Hapus Barang Jasa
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
