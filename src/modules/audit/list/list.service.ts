import { findAuditLogsForExport, resolveEntityNames } from "../audit.repository";
import type { AuditLogWithRelations } from "../audit.repository";
import type { AuditListQuery, AuditListResponse, AuditListEntry } from "./list.schema";

import { FIELD_LABEL_MAP } from "./list.constants";
import { formatValue, getRecordLabel } from "../audit.utils";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function listService(query: AuditListQuery): Promise<AuditListResponse> {
  const rows = await findAuditLogsForExport(query);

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

        if (key === "volume") {
          const beforeVol = isRecord(beforeVal) ? beforeVal : {};
          const afterVol = isRecord(afterVal) ? afterVal : {};
          const volKeys = Array.from(
            new Set([...Object.keys(beforeVol), ...Object.keys(afterVol)]),
          );
          for (const subKey of volKeys) {
            if (!FIELD_LABEL_MAP[subKey]) continue;
            const subBefore = beforeVol[subKey];
            const subAfter = afterVol[subKey];

            const subBeforeStr = subBefore == null ? "" : String(subBefore).trim();
            const subAfterStr = subAfter == null ? "" : String(subAfter).trim();

            if (subBeforeStr !== subAfterStr) {
              hasChanges = true;
              rawChangesList.push({
                row,
                field: subKey,
                oldVal: subBefore,
                newVal: subAfter,
              });
            }
          }
          continue;
        }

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

  // 4. Memory-based Pagination over expanded entries (Opsi B)
  const offset = (query.page - 1) * query.limit;
  const effectiveTotal =
    query.maxrecord !== undefined ? Math.min(data.length, query.maxrecord) : data.length;
  const paginatedData = data.slice(offset, Math.min(offset + query.limit, effectiveTotal));

  return {
    success: true,
    data: paginatedData,
    meta: {
      page: query.page,
      limit: query.limit,
      total: effectiveTotal,
    },
  };
}
