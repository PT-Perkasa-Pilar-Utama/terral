import { findAuditLogs, countAuditLogs, resolveEntityNames } from "../audit.repository";
import type { AuditLogWithRelations } from "../audit.repository";
import type { AuditListQuery, AuditListResponse, AuditListEntry } from "./list.schema";

import { FIELD_LABEL_MAP, VALUE_TRANSLATION_MAP } from "./list.constants";

function formatValue(key: string, value: unknown): string {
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

function getRecordLabel(row: AuditLogWithRelations): string | null {
  if (row.module === "work_orders") {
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

export async function listService(query: AuditListQuery): Promise<AuditListResponse> {
  const [rows, total] = await Promise.all([findAuditLogs(query), countAuditLogs(query)]);

  // 1. Identify which rows are updates and collect all UUID values that might need translation
  const uuidsToLookup = new Set<string>();
  const uuidFields = new Set([
    "customerId",
    "customer_id",
    "materialId",
    "material_id",
    "originLocationId",
    "origin_location_id",
    "destinationLocationId",
    "destination_location_id",
    "vehicleId",
    "vehicle_id",
    "driverId",
    "driver_id",
    "supplierId",
    "supplier_id",
    "vehicleCategoryId",
    "vehicle_category_id",
  ]);

  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  const rawChangesList: Array<{
    row: AuditLogWithRelations;
    field: string | null;
    oldVal: unknown;
    newVal: unknown;
  }> = [];

  for (const row of rows) {
    if (row.action === "update" && row.beforeState && row.afterState) {
      /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
      const before = row.beforeState as Record<string, any>;
      /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
      const after = row.afterState as Record<string, any>;
      const allKeys = Array.from(new Set([...Object.keys(before), ...Object.keys(after)]));
      let hasChanges = false;

      for (const key of allKeys) {
        if (!FIELD_LABEL_MAP[key]) continue; // Only track fields in label map

        const beforeVal = before[key];
        const afterVal = after[key];

        // Diff check
        const beforeStr = beforeVal == null ? "" : String(beforeVal).trim();
        const afterStr = afterVal == null ? "" : String(afterVal).trim();

        if (beforeStr !== afterStr) {
          hasChanges = true;
          rawChangesList.push({
            row,
            field: key,
            oldVal: beforeVal,
            newVal: afterVal,
          });

          if (uuidFields.has(key)) {
            if (beforeVal && typeof beforeVal === "string" && uuidPattern.test(beforeVal)) {
              uuidsToLookup.add(beforeVal);
            }
            if (afterVal && typeof afterVal === "string" && uuidPattern.test(afterVal)) {
              uuidsToLookup.add(afterVal);
            }
          }
        }
      }

      // If update action but no tracked changes found, keep a generic update row
      if (!hasChanges) {
        rawChangesList.push({
          row,
          field: null,
          oldVal: null,
          newVal: null,
        });
      }
    } else {
      // Non-update actions (create, submit, etc.) get returned as single items
      rawChangesList.push({
        row,
        field: null,
        oldVal: null,
        newVal: null,
      });
    }
  }

  // 2. Bulk-resolve UUIDs to human-readable names via repository
  const uuidNameMap = await resolveEntityNames(Array.from(uuidsToLookup));

  // 3. Assemble and map data
  const data: AuditListEntry[] = rawChangesList.map(({ row, field, oldVal, newVal }) => {
    let oldFormatted = formatValue(field ?? "", oldVal);
    let newFormatted = formatValue(field ?? "", newVal);

    // Replace UUID with looked-up name/plate if available
    if (field && uuidFields.has(field)) {
      if (typeof oldVal === "string") {
        const mappedOld = uuidNameMap.get(oldVal);
        if (mappedOld !== undefined) {
          oldFormatted = mappedOld;
        }
      }
      if (typeof newVal === "string") {
        const mappedNew = uuidNameMap.get(newVal);
        if (mappedNew !== undefined) {
          newFormatted = mappedNew;
        }
      }
    }

    return {
      id: row.id,
      module: row.module,
      entity_type: row.entityType,
      entity_id: row.entityId,
      record_label: getRecordLabel(row),
      action: row.action,
      field_changed: field,
      field_label: field ? (FIELD_LABEL_MAP[field] ?? field) : null,
      old_value: field ? oldFormatted : null,
      new_value: field ? newFormatted : null,
      user: row.user
        ? {
            id: row.user.id,
            name: row.user.name,
            username: row.user.username,
          }
        : null,
      ip_address: row.ipAddress,
      created_at: row.createdAt.toISOString(),
    };
  });

  return {
    success: true,
    data,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
    },
  };
}
