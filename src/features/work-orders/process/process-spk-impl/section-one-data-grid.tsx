"use client";

import type { JSX } from "react";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";
import { Pencil, CheckSquare } from "lucide-react";
import Button from "@/components/button";
import { LinkButton } from "@/components/button";

export type SectionOneDataGridProps = {
  workOrder: WorkOrderDetail;
  isSectionOneChecked: boolean;
  onSectionOneCheckedAction: () => void;
};

type GridRow = {
  label: string;
  value: string;
};

function formatOrderType(type: string): string {
  return type === "trucking_material" ? "Trucking & Material" : "Trucking Only";
}

function formatVehicleType(type: string): string {
  return type === "internal" ? "Internal" : "External";
}

function formatCurrency(amount: number): string {
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

function buildGridRows(wo: WorkOrderDetail): GridRow[] {
  return [
    { label: "No. SPK", value: wo.work_order_number },
    { label: "Tanggal Order", value: wo.order_date },
    { label: "Jenis Order", value: formatOrderType(wo.order_type) },
    { label: "Nama Pelanggan", value: wo.customer.name },
    { label: "Lokasi Asal", value: wo.origin_location.name },
    { label: "Lokasi Tujuan", value: wo.destination_location.name },
    {
      label: "Nama Material",
      value: wo.material?.name ?? "-",
    },
    { label: "Jenis Kendaraan", value: formatVehicleType(wo.vehicle_type) },
    { label: "Nopol Kendaraan", value: wo.vehicle.plate_number },
    { label: "Nama Sopir", value: wo.driver.name },
    { label: "No. Surat Jalan", value: wo.delivery_note_number },
    { label: "Nomor DO", value: wo.delivery_order_number ?? "-" },
    {
      label: "Uang Jalan Dimuka",
      value: wo.has_travel_allowance ? formatCurrency(wo.travel_allowance_amount) : "Tidak ada",
    },
  ];
}

export function SectionOneDataGrid({
  workOrder,
  isSectionOneChecked,
  onSectionOneCheckedAction,
}: SectionOneDataGridProps): JSX.Element {
  const rows = buildGridRows(workOrder);

  return (
    <div className="pt-4 px-6 space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
        {rows.map((row) => (
          <div key={row.label} className="flex gap-2">
            <span className="text-sm text-gray-500 w-40 shrink-0">{row.label}</span>
            <span className="text-sm text-gray-800 font-medium">{row.value}</span>
          </div>
        ))}
      </div>

      {!isSectionOneChecked && (
        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <LinkButton variant="outline" href={`/work-orders/${workOrder.id}/edit`}>
            <Pencil size={14} />
            Edit SPK
          </LinkButton>

          <Button type="button" variant="primary" onClick={onSectionOneCheckedAction}>
            <CheckSquare size={14} />
            Section 1 Checked
          </Button>
        </div>
      )}
    </div>
  );
}
