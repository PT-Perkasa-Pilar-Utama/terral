import ExcelJS from "exceljs";
import { db } from "@/db/client";
import { findAuditLogsForExport, resolveEntityNames } from "../audit.repository";
import type { AuditLogWithRelations } from "../audit.repository";
import { FIELD_LABEL_MAP } from "../list/list.constants";
import { putObject, presignedGetUrl } from "@/lib/s3";
import { auditService } from "../audit.service";
import type { AuditExportRequest, AuditExportResponse } from "./export.schema";
import { formatValue, getRecordLabel } from "../audit.utils";

type ExportServiceInput = AuditExportRequest & {
  actorId: string;
  ipAddress: string | null;
};

export async function exportService(
  input: ExportServiceInput,
): Promise<AuditExportResponse["data"]> {
  const { actorId, ipAddress, include_raw, ...filters } = input;

  return await db.transaction(async (tx) => {
    // 1. Fetch filtered audit logs
    const rows = await findAuditLogsForExport(filters, tx);

    // 2. Identify update changes and collect UUIDs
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
          if (!FIELD_LABEL_MAP[key]) continue;

          const beforeVal = before[key];
          const afterVal = after[key];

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

        if (!hasChanges) {
          rawChangesList.push({
            row,
            field: null,
            oldVal: null,
            newVal: null,
          });
        }
      } else {
        rawChangesList.push({
          row,
          field: null,
          oldVal: null,
          newVal: null,
        });
      }
    }

    // 3. Resolve UUID labels
    const uuidNameMap = await resolveEntityNames(Array.from(uuidsToLookup), tx);

    // 4. Map to Excel rows in Bahasa Indonesia
    const sheetData = rawChangesList.map(({ row, field, oldVal, newVal }) => {
      let oldFormatted = formatValue(field ?? "", oldVal);
      let newFormatted = formatValue(field ?? "", newVal);

      if (field && uuidFields.has(field)) {
        if (typeof oldVal === "string") {
          const mappedOld = uuidNameMap.get(oldVal);
          if (mappedOld !== undefined) oldFormatted = mappedOld;
        }
        if (typeof newVal === "string") {
          const mappedNew = uuidNameMap.get(newVal);
          if (mappedNew !== undefined) newFormatted = mappedNew;
        }
      }

      const rowObj: Record<string, string | null> = {
        "Tanggal & Waktu": row.createdAt.toISOString(),
        Pengguna: row.user ? row.user.name : "-",
        Modul: row.module,
        Aksi: row.action,
        Record: getRecordLabel(row),
        Kolom: field ? (FIELD_LABEL_MAP[field] ?? field) : "-",
        "Nilai Lama": field ? oldFormatted : "-",
        "Nilai Baru": field ? newFormatted : "-",
        "Alamat IP": row.ipAddress,
      };

      if (include_raw) {
        rowObj["Data Sebelum (Raw)"] = row.beforeState ? JSON.stringify(row.beforeState) : "-";
        rowObj["Data Sesudah (Raw)"] = row.afterState ? JSON.stringify(row.afterState) : "-";
      }

      return rowObj;
    });

    // 5. Render to XLSX workbook using ExcelJS
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Audit Trail");

    const headers = [
      "Tanggal & Waktu",
      "Pengguna",
      "Modul",
      "Aksi",
      "Record",
      "Kolom",
      "Nilai Lama",
      "Nilai Baru",
      "Alamat IP",
    ];
    if (include_raw) {
      headers.push("Data Sebelum (Raw)", "Data Sesudah (Raw)");
    }

    ws.columns = headers.map((h) => ({ header: h, key: h }));
    for (const row of sheetData) {
      ws.addRow(row);
    }
    const buffer = Buffer.from(await wb.xlsx.writeBuffer());

    // 6. Generate filename and upload to S3
    const dateStr = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(
      new Date(),
    );
    const hash = crypto.randomUUID();
    const s3Path = `exports/audit/${dateStr}-${hash}.xlsx`;

    await putObject({
      key: s3Path,
      body: buffer,
      contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    const downloadUrl = presignedGetUrl(s3Path);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    const exportId = crypto.randomUUID();

    // 7. Log audit entry for the export itself
    await auditService.log(tx, {
      userId: actorId,
      module: "audit",
      entityType: "audit",
      entityId: exportId,
      action: "audit_export",
      beforeState: null,
      afterState: {
        filters,
        include_raw,
        s3_key: s3Path,
      },
      ipAddress,
    });

    return {
      export_id: exportId,
      download_url: downloadUrl,
      expires_at: expiresAt,
      row_count: rows.length,
    };
  });
}
