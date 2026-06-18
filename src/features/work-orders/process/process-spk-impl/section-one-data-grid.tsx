"use client";

import type { JSX } from "react";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";
import { PencilLine, CheckCheck } from "lucide-react";
import Button from "@/components/button";
import { LinkButton } from "@/components/button";
import { formatDisplayDateIndo } from "@/lib/utils";

export type SectionOneDataGridProps = {
  workOrder: WorkOrderDetail;
  isSectionOneChecked: boolean;
  onSectionOneCheckedAction: () => void;
  showEditButton?: boolean;
  showCheckButton?: boolean;
};

type GridCell = {
  label: string;
  value: string;
};

function formatOrderType(type: "trucking_material" | "trucking_only"): string {
  return type === "trucking_material" ? "Trucking & Material" : "Trucking Only";
}

function formatVehicleType(type: "internal" | "external"): string {
  return type === "internal" ? "Internal" : "External";
}

function formatCurrency(amount: number): string {
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

function buildGridColumns(wo: WorkOrderDetail): [GridCell[], GridCell[], GridCell[]] {
  const column1: GridCell[] = [
    { label: "Nomor SPK", value: wo.work_order_number },
    { label: "Tanggal Order", value: formatDisplayDateIndo(wo.order_date) },
    { label: "Jenis Order", value: formatOrderType(wo.order_type) },
    { label: "Nama Pelanggan", value: wo.customer.name },
    { label: "Nama Material", value: wo.material?.name ?? "-" },
  ];

  const column2: GridCell[] = [
    { label: "Lokasi Asal", value: wo.origin_location.name },
    { label: "Lokasi Tujuan", value: wo.destination_location.name },
    { label: "Jenis Kendaraan", value: formatVehicleType(wo.vehicle_type) },
    { label: "Nopol Kendaraan", value: wo.vehicle.plate_number },
    { label: "Nama Sopir", value: wo.driver.name },
  ];

  const travelAllowanceValue = wo.has_travel_allowance
    ? formatCurrency(wo.travel_allowance_amount)
    : "Rp 0";

  const additionalAllowanceValue = formatCurrency(wo.additional_travel_allowance_amount);

  const column3: GridCell[] = [
    { label: "Nomor Surat Jalan", value: wo.delivery_note_number },
    { label: "Nomor DO", value: wo.delivery_order_number ?? "-" },
    { label: "Uang Jalan dimuka", value: travelAllowanceValue },
    {
      label: "Penambahan Uang Jalan dimuka",
      value: additionalAllowanceValue,
    },
    { label: "Total Uang Jalan dimuka", value: formatCurrency(wo.total_travel_allowance_amount) },
  ];

  return [column1, column2, column3];
}

export function SectionOneDataGrid({
  workOrder,
  onSectionOneCheckedAction,
  showEditButton = false,
  showCheckButton = false,
}: SectionOneDataGridProps): JSX.Element {
  const [col1, col2, col3] = buildGridColumns(workOrder);

  const allCells: GridCell[] = [];
  for (let i = 0; i < 5; i++) {
    const c1 = col1[i];
    if (c1) allCells.push(c1);

    const c2 = col2[i];
    if (c2) allCells.push(c2);

    const c3 = col3[i];
    if (c3) allCells.push(c3);
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-gray-200 border-y border-gray-200">
        {allCells.map((cell, idx) => (
          <div key={`${cell.label}-${idx}`} className="bg-white px-6 py-3">
            <div className="flex items-center justify-between gap-4">
              <span className="text-gray-500 text-sm">{cell.label}</span>
              <span className="text-gray-900 text-sm font-medium text-right wrap-break-word">
                {cell.value}
              </span>
            </div>
          </div>
        ))}
      </div>

      {(showEditButton || showCheckButton) && (
        <div className="flex flex-wrap items-center justify-end gap-2.5 px-6">
          {showEditButton && (
            <LinkButton variant="outline" href={`/work-orders/${workOrder.id}/edit`}>
              <PencilLine size={14} />
              Edit SPK
            </LinkButton>
          )}

          {showCheckButton && (
            <Button type="button" variant="primary" onClick={onSectionOneCheckedAction}>
              <CheckCheck size={14} />
              Section I Checked
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
