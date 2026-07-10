import type { AuditLogWithRelations } from "./audit.repository";
import { VALUE_TRANSLATION_MAP } from "./list/list.constants";

export function formatValue(key: string, value: unknown): string {
  if (value === null || value === undefined) return "-";
  if (typeof value === "boolean") return value ? "Ya" : "Tidak";

  const valStr = String(value);
  const translation = VALUE_TRANSLATION_MAP[valStr];
  if (translation !== undefined) {
    return translation;
  }

  // Format amount fields nicely
  if (key.toLowerCase().includes("amount") && !isNaN(Number(value))) {
    return `Rp ${Math.round(Number(value)).toLocaleString("id-ID")}`;
  }

  return valStr;
}

export function getRecordLabel(row: AuditLogWithRelations): string | null {
  if (row.module === "work_orders" || row.entityType === "voucher") {
    return row.workOrderDisplayNumber ?? row.workOrderNumber ?? null;
  }
  // Master data
  if (row.entityType === "driver") return row.driverName ?? row.driverCode ?? null;
  if (row.entityType === "vehicle") return row.vehiclePlate ?? null;
  if (row.entityType === "location") return row.locationName ?? row.locationCode ?? null;
  if (row.entityType === "material") return row.materialName ?? row.materialCode ?? null;
  if (row.entityType === "customer") return row.customerName ?? row.customerCode ?? null;
  if (row.entityType === "supplier") return row.supplierName ?? row.supplierCode ?? null;

  // Fallback check snapshots
  const state = row.afterState || row.beforeState;
  if (state && typeof state === "object") {
    /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
    const s = state as Record<string, any>;
    if (row.module === "work_orders" || row.entityType === "work_order") {
      return (
        s.displayNumber ?? s.display_number ?? s.workOrderNumber ?? s.work_order_number ?? null
      );
    }
    if (row.entityType === "vehicle") {
      return s.plateNumber ?? s.plate_number ?? null;
    }
    return s.name ?? s.code ?? null;
  }

  return null;
}
