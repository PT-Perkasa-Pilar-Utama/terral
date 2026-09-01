import type { AuditLogWithRelations } from "./audit.repository";
import { VALUE_TRANSLATION_MAP } from "./list/list.constants";
import { stripDeletedSuffix } from "@/lib/utils";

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
    const woNum = row.workOrderDisplayNumber ?? row.workOrderNumber;
    if (woNum) return woNum;
  }
  // Master data
  if (row.entityType === "driver") {
    const val = row.driverName ?? row.driverCode;
    if (val) return stripDeletedSuffix(val);
  }
  if (row.entityType === "vehicle") {
    if (row.vehiclePlate) return stripDeletedSuffix(row.vehiclePlate);
  }
  if (row.entityType === "location") {
    const val = row.locationName ?? row.locationCode;
    if (val) return stripDeletedSuffix(val);
  }
  if (row.entityType === "material") {
    const val = row.materialName ?? row.materialCode;
    if (val) return stripDeletedSuffix(val);
  }
  if (row.entityType === "customer") {
    const val = row.customerName ?? row.customerCode;
    if (val) return stripDeletedSuffix(val);
  }
  if (row.entityType === "supplier") {
    const val = row.supplierName ?? row.supplierCode;
    if (val) return stripDeletedSuffix(val);
  }

  // Fallback check snapshots
  const state = row.afterState || row.beforeState;
  if (state && typeof state === "object") {
    const s = state as Record<string, unknown>;
    if (row.module === "work_orders" || row.entityType === "work_order") {
      const woNum =
        s.displayNumber ?? s.display_number ?? s.workOrderNumber ?? s.work_order_number ?? null;
      return typeof woNum === "string" ? woNum : null;
    }
    if (row.entityType === "vehicle") {
      const plate = s.plateNumber ?? s.plate_number ?? null;
      return typeof plate === "string" ? stripDeletedSuffix(plate) : null;
    }
    const nameOrCode = s.name ?? s.code ?? null;
    return typeof nameOrCode === "string" ? stripDeletedSuffix(nameOrCode) : null;
  }

  return null;
}
