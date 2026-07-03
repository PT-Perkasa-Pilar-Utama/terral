import { db } from "@/db/client";
import {
  findCategoryByTypeAndNameOrId,
  findMaterialsByCodes,
  findMaterialsByNames,
  insertMaterial,
} from "../master-data.repository";
import { invalidateCacheNamespace } from "@/lib/cache";
import { auditService } from "@/modules/audit/audit.service";
import { parseExcel, InvalidImportDataError, BadRequestError } from "../bulk/bulk.utils";
import { materialCreateSchema } from "../master-data.schema";

export type MaterialsImportServiceInput = {
  fileBuffer: Buffer;
  actorId: string;
  ipAddress: string | null;
};

export async function materialsImportService(
  input: MaterialsImportServiceInput,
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
    category: string;
    defaultUnit: "ton" | "m3" | "RIT";
  }> = [];

  const validationConflicts: Array<{ row: number; key: string; field?: string; message: string }> =
    [];
  const duplicateConflicts: Array<{ row: number; key: string; field?: string; message: string }> =
    [];

  // Track codes and names in the uploaded file to detect duplicates within the spreadsheet itself
  const seenCodes = new Set<string>();
  const seenNames = new Set<string>();

  for (const raw of rawRows) {
    const rowNum = Number(raw._rowNumber);
    const rawCode = typeof raw["Kode"] === "string" ? raw["Kode"] : "";
    const code = rawCode.trim().toUpperCase();
    const name = typeof raw["Nama Barang/Jasa"] === "string" ? raw["Nama Barang/Jasa"] : "";
    const category = typeof raw["Kategori"] === "string" ? raw["Kategori"] : "";
    let defaultUnit = typeof raw["Satuan Standar"] === "string" ? raw["Satuan Standar"].trim() : "";

    const lowerUnit = defaultUnit.toLowerCase();
    if (lowerUnit === "ton") defaultUnit = "ton";
    else if (lowerUnit === "m3") defaultUnit = "m3";
    else if (lowerUnit === "rit") defaultUnit = "RIT";

    const parsed = materialCreateSchema.safeParse({
      code,
      name,
      category,
      default_unit: defaultUnit,
    });

    if (!parsed.success) {
      validationConflicts.push({
        row: rowNum,
        key: code || `Baris ${rowNum}`,
        message: parsed.error.issues.map((e: { message: string }) => e.message).join(", "),
      });
      continue;
    }

    const normalizedCode = parsed.data.code.toUpperCase();
    const normalizedName = parsed.data.name;

    if (seenCodes.has(normalizedCode)) {
      duplicateConflicts.push({
        row: rowNum,
        key: normalizedCode,
        field: "code",
        message: "Kode Material terduplikasi di dalam file",
      });
      continue;
    }
    const normNameLower = normalizedName.toLowerCase();
    if (seenNames.has(normNameLower)) {
      duplicateConflicts.push({
        row: rowNum,
        key: normalizedName,
        field: "name",
        message: "Nama Material terduplikasi di dalam file",
      });
      continue;
    }
    seenCodes.add(normalizedCode);
    seenNames.add(normNameLower);

    parsedRows.push({
      rowNumber: rowNum,
      code: normalizedCode,
      name: normalizedName.toUpperCase(),
      category: parsed.data.category,
      defaultUnit: parsed.data.default_unit,
    });
  }

  // We do not throw early here! We proceed to check the database for the valid rows,
  // so we can present ALL errors (in-file and in-db) to the user at once.

  // 3. Process database inserts inside transaction
  const result = await db.transaction(async (tx) => {
    // Check database for existing materials with matching codes or names
    const codesToCheck = parsedRows.map((r) => r.code);
    const namesToCheck = parsedRows.map((r) => r.name);

    const [existingListByCodes, existingListByNames] = await Promise.all([
      findMaterialsByCodes(codesToCheck, tx),
      findMaterialsByNames(namesToCheck, tx),
    ]);

    const existingCodes = new Set(existingListByCodes.map((m) => m.code.toUpperCase()));
    const existingNames = new Set(existingListByNames.map((m) => m.name.toLowerCase()));

    const dbConflictsValidation: Array<{
      row: number;
      key: string;
      field?: string;
      message: string;
    }> = [];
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
      category: string;
      categoryId: string;
      defaultUnit: "ton" | "m3" | "RIT";
    }> = [];
    for (const row of parsedRows) {
      if (existingCodes.has(row.code)) {
        dbConflictsDuplicate.push({
          row: row.rowNumber,
          key: row.code,
          field: "code",
          message: "Material dengan kode tersebut sudah terdaftar di sistem",
        });
        continue;
      }
      if (existingNames.has(row.name.toLowerCase())) {
        dbConflictsDuplicate.push({
          row: row.rowNumber,
          key: row.name,
          field: "name",
          message: "Material dengan nama tersebut sudah terdaftar di sistem",
        });
        continue;
      }
      const category = await findCategoryByTypeAndNameOrId("material", row.category, tx);
      if (!category || !category.id) {
        dbConflictsValidation.push({
          row: row.rowNumber,
          key: row.code,
          field: "categoryId",
          message: `Kategori "${row.category}" tidak ditemukan`,
        });
        continue;
      }
      rowsToInsert.push({
        rowNumber: row.rowNumber,
        code: row.code,
        name: row.name,
        category: row.category,
        categoryId: category.id,
        defaultUnit: row.defaultUnit,
      });
    }

    const allValidationConflicts = [...validationConflicts, ...dbConflictsValidation].sort(
      (a, b) => a.row - b.row,
    );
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
      const newMaterial = await insertMaterial(
        {
          code: row.code,
          name: row.name,
          categoryId: row.categoryId,
          defaultUnit: row.defaultUnit,
        },
        tx,
      );

      // Audit log per material insert in the same transaction
      await auditService.log(tx, {
        userId: actorId,
        module: "master_data",
        entityType: "material",
        entityId: newMaterial.id ?? "",
        action: "create",
        beforeState: null,
        afterState: {
          id: newMaterial.id,
          code: newMaterial.code,
          name: newMaterial.name,
          category: row.category,
          default_unit: newMaterial.defaultUnit,
          is_active: newMaterial.isActive,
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

  await invalidateCacheNamespace("mdcache:materials:*");

  return result;
}
