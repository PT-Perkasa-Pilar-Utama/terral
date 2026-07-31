import { db } from "@/db/client";
import { findCategoryByTypeAndName, insertCategory } from "../master-data.repository";
import { parseExcel, InvalidImportDataError, BadRequestError } from "../bulk/bulk.utils";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";
import { categoryCreateSchema } from "../master-data.schema";

export type CategoriesImportServiceInput = {
  fileBuffer: Buffer;
  actorId: string;
  ipAddress: string | null;
};

function mapExcelTypeToEnum(
  val: string,
): "supplier" | "customer" | "material" | "vehicle" | "unit" | null {
  const v = val.trim().toLowerCase();
  if (v === "customer" || v === "kategori pelanggan" || v === "pelanggan") return "customer";
  if (v === "supplier" || v === "kategori pemasok" || v === "pemasok") return "supplier";
  if (v === "material" || v === "kategori barang dan jasa" || v === "barang dan jasa")
    return "material";
  if (v === "vehicle" || v === "kategori kendaraan" || v === "kendaraan") return "vehicle";
  if (
    v === "unit" ||
    v === "kategori unit jual dan beli" ||
    v === "unit jual dan beli" ||
    v === "unit"
  )
    return "unit";
  return null;
}

export async function categoriesImportService(
  input: CategoriesImportServiceInput,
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
    type: "supplier" | "customer" | "material" | "vehicle" | "unit";
    name: string;
  }> = [];

  const validationConflicts: Array<{ row: number; key: string; field?: string; message: string }> =
    [];
  const duplicateConflicts: Array<{ row: number; key: string; field?: string; message: string }> =
    [];

  // Track composite keys in the uploaded file to detect duplicates within the spreadsheet itself
  const seenComposites = new Set<string>();

  for (const raw of rawRows) {
    const rowNum = Number(raw._rowNumber);
    const rawType = typeof raw["Jenis Kategori"] === "string" ? raw["Jenis Kategori"] : "";
    const name = typeof raw["Nama Kategori"] === "string" ? raw["Nama Kategori"] : "";

    const type = mapExcelTypeToEnum(rawType);
    if (!type) {
      validationConflicts.push({
        row: rowNum,
        key: name || `Baris ${rowNum}`,
        message: "Jenis kategori tidak valid",
      });
      continue;
    }

    const parsed = categoryCreateSchema.safeParse({ type, name });
    if (!parsed.success) {
      validationConflicts.push({
        row: rowNum,
        key: name || `Baris ${rowNum}`,
        message: parsed.error.issues.map((e: { message: string }) => e.message).join(", "),
      });
      continue;
    }

    const normalizedName = parsed.data.name;
    const compositeKey = `${type}::${normalizedName.toLowerCase()}`;

    if (seenComposites.has(compositeKey)) {
      duplicateConflicts.push({
        row: rowNum,
        key: normalizedName,
        field: "name",
        message: "Kategori terduplikasi di dalam file",
      });
      continue;
    }
    seenComposites.add(compositeKey);

    parsedRows.push({
      rowNumber: rowNum,
      type,
      name: normalizedName,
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
      type: "supplier" | "customer" | "material" | "vehicle" | "unit";
      name: string;
    }> = [];

    for (const row of parsedRows) {
      const existing = await findCategoryByTypeAndName(row.type, row.name, tx);
      if (existing) {
        dbConflictsDuplicate.push({
          row: row.rowNumber,
          key: row.name,
          field: "name",
          message: "Kategori dengan jenis dan nama tersebut sudah terdaftar di sistem",
        });
        continue;
      }

      rowsToInsert.push(row);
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
      const newCategory = await insertCategory(
        {
          type: row.type,
          name: row.name,
        },
        tx,
      );

      // Audit log per category insert in the same transaction
      await auditService.log(tx, {
        userId: actorId,
        module: "master_data",
        entityType: "category",
        entityId: newCategory.id ?? "",
        action: "create",
        beforeState: null,
        afterState: {
          id: newCategory.id,
          type: newCategory.type,
          name: newCategory.name,
          is_active: newCategory.isActive,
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

  await invalidateCacheNamespace("mdcache:categories:*");

  return result;
}
