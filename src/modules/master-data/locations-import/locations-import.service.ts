import { db } from "@/db/client";
import { locations } from "@/db/schema";
import { eq, inArray, and, or } from "drizzle-orm";
import { insertLocation } from "../master-data.repository";
import { parseExcel, InvalidImportDataError, BadRequestError } from "../bulk/bulk.utils";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";
import { locationCreateSchema } from "../master-data.schema";

export type LocationsImportServiceInput = {
  fileBuffer: Buffer;
  actorId: string;
  ipAddress: string | null;
};

function mapExcelTypeToEnum(val: string): "origin" | "destination" | "bidirectional" | null {
  const v = val.trim().toLowerCase();
  if (v === "asal" || v === "origin") return "origin";
  if (v === "tujuan" || v === "destination") return "destination";
  if (v === "dua arah" || v === "asal & tujuan" || v === "bidirectional" || v === "")
    return "bidirectional";
  return null;
}

export async function locationsImportService(
  input: LocationsImportServiceInput,
): Promise<{ imported: number; skipped: number; conflicts: unknown[] }> {
  const { fileBuffer, actorId, ipAddress } = input;

  // 1. Parse Excel data
  const rawRows = await parseExcel(fileBuffer);
  if (rawRows.length === 0) {
    throw new BadRequestError("INVALID_FILE_FORMAT", "File import kosong atau tidak valid");
  }

  // 2. Perform validations & collect row errors/conflicts
  const parsedRows: Array<{
    rowNumber: number;
    code: string;
    name: string;
    type: "origin" | "destination" | "bidirectional";
  }> = [];

  const validationConflicts: Array<{ row: number; key: string; field?: string; message: string }> =
    [];
  const duplicateConflicts: Array<{ row: number; key: string; field?: string; message: string }> =
    [];

  const seenCodes = new Set<string>();
  const seenNames = new Set<string>();

  for (const raw of rawRows) {
    const rowNum = Number(raw._rowNumber);
    const code = typeof raw["Kode Lokasi"] === "string" ? raw["Kode Lokasi"] : "";
    const name = typeof raw["Nama Lokasi"] === "string" ? raw["Nama Lokasi"] : "";
    const rawType = typeof raw["Tipe Lokasi"] === "string" ? raw["Tipe Lokasi"] : "";

    const type = mapExcelTypeToEnum(rawType);
    if (!type) {
      validationConflicts.push({
        row: rowNum,
        key: name || `Baris ${rowNum}`,
        field: "type",
        message: "Tipe lokasi tidak valid",
      });
      continue;
    }

    const parsed = locationCreateSchema.safeParse({ code, name, type });
    if (!parsed.success) {
      validationConflicts.push({
        row: rowNum,
        key: name || `Baris ${rowNum}`,
        message: parsed.error.issues.map((e: { message: string }) => e.message).join(", "),
      });
      continue;
    }

    const normCode = parsed.data.code.toUpperCase();
    const normName = parsed.data.name.toUpperCase();

    if (seenCodes.has(normCode)) {
      duplicateConflicts.push({
        row: rowNum,
        key: normCode,
        field: "code",
        message: "Kode Lokasi terduplikasi di dalam file",
      });
      continue;
    }
    if (seenNames.has(normName)) {
      duplicateConflicts.push({
        row: rowNum,
        key: normName,
        field: "name",
        message: "Nama Lokasi terduplikasi di dalam file",
      });
      continue;
    }

    seenCodes.add(normCode);
    seenNames.add(normName);

    parsedRows.push({
      rowNumber: rowNum,
      code: normCode,
      name: normName,
      type,
    });
  }

  // 3. Process database inserts inside transaction
  const result = await db.transaction(async (tx) => {
    const dbConflictsDuplicate: Array<{
      row: number;
      key: string;
      field?: string;
      message: string;
    }> = [];
    const rowsToInsert: Array<{
      rowNumber: number;
      code: string;
      name: string;
      type: "origin" | "destination" | "bidirectional";
    }> = [];

    if (parsedRows.length > 0) {
      const codesToCheck = parsedRows.map((r) => r.code);
      const namesToCheck = parsedRows.map((r) => r.name);

      const existingList = await tx
        .select()
        .from(locations)
        .where(
          and(
            eq(locations.isActive, true),
            or(inArray(locations.code, codesToCheck), inArray(locations.name, namesToCheck)),
          ),
        );

      const existingCodes = new Set(existingList.map((l) => l.code.toUpperCase()));
      const existingNames = new Set(existingList.map((l) => l.name.toUpperCase()));

      for (const row of parsedRows) {
        if (existingCodes.has(row.code)) {
          dbConflictsDuplicate.push({
            row: row.rowNumber,
            key: row.code,
            field: "code",
            message: "Kode Lokasi sudah terdaftar di sistem",
          });
          continue;
        }
        if (existingNames.has(row.name)) {
          dbConflictsDuplicate.push({
            row: row.rowNumber,
            key: row.name,
            field: "name",
            message: "Nama Lokasi sudah terdaftar di sistem",
          });
          continue;
        }

        rowsToInsert.push(row);
      }
    }

    const allValidationConflicts = [...validationConflicts].sort((a, b) => a.row - b.row);
    const allDuplicateConflicts = [...duplicateConflicts, ...dbConflictsDuplicate].sort(
      (a, b) => a.row - b.row,
    );

    const allConflicts = [...allValidationConflicts, ...allDuplicateConflicts].sort(
      (a, b) => a.row - b.row,
    );
    if (allConflicts.length > 0) {
      throw new InvalidImportDataError(allConflicts);
    }

    // Insert rows
    let imported = 0;
    for (const row of rowsToInsert) {
      const newLoc = await insertLocation(
        {
          code: row.code,
          name: row.name,
          type: row.type,
        },
        tx,
      );

      // Audit log per location insert in the same transaction
      await auditService.log(tx, {
        userId: actorId,
        module: "master_data",
        entityType: "location",
        entityId: newLoc.id ?? "",
        action: "create",
        beforeState: null,
        afterState: {
          id: newLoc.id,
          code: newLoc.code,
          name: newLoc.name,
          type: newLoc.type,
          is_active: newLoc.isActive,
        },
        ipAddress,
      });

      imported++;
    }

    return {
      imported,
      skipped: 0,
      conflicts: [],
    };
  });

  await invalidateCacheNamespace("mdcache:locations:*");

  return result;
}
