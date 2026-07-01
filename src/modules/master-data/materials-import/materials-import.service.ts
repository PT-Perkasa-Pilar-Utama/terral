import { db } from "@/db/client";
import {
  findCategoryByTypeAndNameOrId,
  findMaterialsByCodes,
  insertMaterial,
} from "../master-data.repository";
import { invalidateCacheNamespace } from "@/lib/cache";
import { auditService } from "@/modules/audit/audit.service";
import { parseExcel, DuplicateImportDataError, BadRequestError } from "../bulk/bulk.utils";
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

  const conflicts: Array<{ row: number; key: string; message: string }> = [];

  // Track codes in the uploaded file to detect duplicates within the spreadsheet itself
  const seenCodes = new Set<string>();

  for (const raw of rawRows) {
    const rowNum = Number(raw._rowNumber);
    const rawCode = typeof raw["Kode"] === "string" ? raw["Kode"] : "";
    const code = rawCode.trim().toUpperCase();
    const name = typeof raw["Nama Barang/Jasa"] === "string" ? raw["Nama Barang/Jasa"] : "";
    const category = typeof raw["Kategori"] === "string" ? raw["Kategori"] : "";
    const defaultUnit = typeof raw["Satuan Standar"] === "string" ? raw["Satuan Standar"] : "";

    const parsed = materialCreateSchema.safeParse({
      code,
      name,
      category,
      default_unit: defaultUnit,
    });

    if (!parsed.success) {
      conflicts.push({
        row: rowNum,
        key: code || `Baris ${rowNum}`,
        message: parsed.error.issues.map((e: { message: string }) => e.message).join(", "),
      });
      continue;
    }

    if (seenCodes.has(code)) {
      conflicts.push({
        row: rowNum,
        key: code,
        message: "Kode Material terduplikasi di dalam file",
      });
      continue;
    }
    seenCodes.add(code);

    parsedRows.push({
      rowNumber: rowNum,
      code,
      name: name.trim().toUpperCase(),
      category: category.trim(),
      defaultUnit: defaultUnit as "ton" | "m3" | "RIT",
    });
  }

  if (conflicts.length > 0) {
    throw new DuplicateImportDataError(conflicts);
  }

  // 3. Process database inserts inside transaction
  const result = await db.transaction(async (tx) => {
    // Check database for existing materials with matching codes
    const codesToCheck = parsedRows.map((r) => r.code);
    const existingList = await findMaterialsByCodes(codesToCheck, tx);
    const existingCodes = new Set(existingList.map((m) => m.code.toUpperCase()));

    const dbConflicts: Array<{ row: number; key: string; message: string }> = [];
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
        dbConflicts.push({
          row: row.rowNumber,
          key: row.code,
          message: "Material dengan kode tersebut sudah terdaftar di sistem",
        });
        continue;
      }
      const category = await findCategoryByTypeAndNameOrId("material", row.category, tx);
      if (!category || !category.id) {
        dbConflicts.push({
          row: row.rowNumber,
          key: row.code,
          message: `Kategori "${row.category}" tidak ditemukan`,
        });
        continue;
      }
      rowsToInsert.push({ ...row, categoryId: category.id });
    }

    if (dbConflicts.length > 0) {
      throw new DuplicateImportDataError(dbConflicts);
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
