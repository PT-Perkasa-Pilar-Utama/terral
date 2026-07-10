import { db } from "@/db/client";
import { drivers } from "@/db/schema";
import { eq, and, or, inArray } from "drizzle-orm";
import { insertDriver } from "../master-data.repository";
import { parseExcel, InvalidImportDataError, BadRequestError } from "../bulk/bulk.utils";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";
import { driverCreateSchema } from "../master-data.schema";

export type DriversImportServiceInput = {
  fileBuffer: Buffer;
  actorId: string;
  ipAddress: string | null;
};

export async function driversImportService(
  input: DriversImportServiceInput,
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
    idCardNumber: string | null;
    driverLicenseNumber: string | null;
    phone: string | null;
  }> = [];

  const validationConflicts: Array<{ row: number; key: string; field?: string; message: string }> =
    [];
  const duplicateConflicts: Array<{ row: number; key: string; field?: string; message: string }> =
    [];

  const seenCodes = new Set<string>();
  const seenNames = new Set<string>();

  for (const raw of rawRows) {
    const rowNum = Number(raw._rowNumber);
    const code = typeof raw["Kode Sopir"] === "string" ? raw["Kode Sopir"] : "";
    const name = typeof raw["Nama Sopir"] === "string" ? raw["Nama Sopir"] : "";
    const idCard = typeof raw["No. KTP"] === "string" ? raw["No. KTP"] : "";
    const sim = typeof raw["No. SIM"] === "string" ? raw["No. SIM"] : "";
    const phone = typeof raw["No. Telepon"] === "string" ? raw["No. Telepon"] : "";

    const parsed = driverCreateSchema.safeParse({
      code,
      name,
      id_card_number: idCard || null,
      driver_license_number: sim || null,
      phone: phone || null,
    });

    if (!parsed.success) {
      validationConflicts.push({
        row: rowNum,
        key: name || `Baris ${rowNum}`,
        message: parsed.error.issues.map((e: { message: string }) => e.message).join(", "),
      });
      continue;
    }

    const normCode = parsed.data.code.trim();
    const normName = parsed.data.name;

    if (seenCodes.has(normCode.toLowerCase())) {
      duplicateConflicts.push({
        row: rowNum,
        key: normCode,
        field: "code",
        message: "Kode Sopir terduplikasi di dalam file",
      });
      continue;
    }
    if (seenNames.has(normName.toLowerCase())) {
      duplicateConflicts.push({
        row: rowNum,
        key: normName,
        field: "name",
        message: "Nama Sopir terduplikasi di dalam file",
      });
      continue;
    }

    seenCodes.add(normCode.toLowerCase());
    seenNames.add(normName.toLowerCase());

    parsedRows.push({
      rowNumber: rowNum,
      code: normCode,
      name: normName,
      idCardNumber: parsed.data.id_card_number || null,
      driverLicenseNumber: parsed.data.driver_license_number || null,
      phone: parsed.data.phone || null,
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
      idCardNumber: string | null;
      driverLicenseNumber: string | null;
      phone: string | null;
    }> = [];

    if (parsedRows.length > 0) {
      const codesToCheck = parsedRows.map((r) => r.code);
      const namesToCheck = parsedRows.map((r) => r.name);

      const existingList = await tx
        .select()
        .from(drivers)
        .where(
          and(
            eq(drivers.isActive, true),
            or(inArray(drivers.code, codesToCheck), inArray(drivers.name, namesToCheck)),
          ),
        );

      const existingCodes = new Set(existingList.map((d) => d.code.toUpperCase()));
      const existingNames = new Set(existingList.map((d) => d.name.toUpperCase()));

      for (const row of parsedRows) {
        if (existingCodes.has(row.code.toUpperCase())) {
          dbConflictsDuplicate.push({
            row: row.rowNumber,
            key: row.code,
            field: "code",
            message: "Data sopir sudah tersimpan",
          });
          continue;
        }
        if (existingNames.has(row.name.toUpperCase())) {
          dbConflictsDuplicate.push({
            row: row.rowNumber,
            key: row.name,
            field: "name",
            message: "Data sopir sudah tersimpan",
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
      const newDriver = await insertDriver(
        {
          code: row.code,
          name: row.name,
          idCardNumber: row.idCardNumber,
          driverLicenseNumber: row.driverLicenseNumber,
          phone: row.phone,
        },
        tx,
      );

      // Audit log per driver insert
      await auditService.log(tx, {
        userId: actorId,
        module: "master_data",
        entityType: "driver",
        entityId: newDriver.id ?? "",
        action: "create",
        beforeState: null,
        afterState: {
          id: newDriver.id,
          code: newDriver.code,
          name: newDriver.name,
          id_card_number: newDriver.idCardNumber,
          driver_license_number: newDriver.driverLicenseNumber,
          phone: newDriver.phone,
          is_active: newDriver.isActive,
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

  await invalidateCacheNamespace("mdcache:drivers:*");

  return result;
}
