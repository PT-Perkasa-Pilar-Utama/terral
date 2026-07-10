import { db } from "@/db/client";
import { suppliers } from "@/db/schema";
import { eq, and, or, inArray } from "drizzle-orm";
import {
  findCategoryByTypeAndNameOrId,
  getNextSupplierCode,
  insertSupplier,
} from "../master-data.repository";
import { parseExcel, InvalidImportDataError, BadRequestError } from "../bulk/bulk.utils";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";
import { supplierCreateSchema } from "../master-data.schema";

export type SuppliersImportServiceInput = {
  fileBuffer: Buffer;
  actorId: string;
  ipAddress: string | null;
};

export async function suppliersImportService(
  input: SuppliersImportServiceInput,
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
    name: string;
    inisial: string;
    category: string;
  }> = [];

  const validationConflicts: Array<{ row: number; key: string; field?: string; message: string }> =
    [];
  const duplicateConflicts: Array<{ row: number; key: string; field?: string; message: string }> =
    [];

  const seenNames = new Set<string>();
  const seenInitials = new Set<string>();

  for (const raw of rawRows) {
    const rowNum = Number(raw._rowNumber);
    const name = typeof raw["Nama Pemasok"] === "string" ? raw["Nama Pemasok"] : "";
    const inisial = typeof raw["Nama Inisial"] === "string" ? raw["Nama Inisial"] : "";
    const category = typeof raw["Kategori Pemasok"] === "string" ? raw["Kategori Pemasok"] : "";

    const parsed = supplierCreateSchema.safeParse({ name, inisial, category });
    if (!parsed.success) {
      validationConflicts.push({
        row: rowNum,
        key: name || `Baris ${rowNum}`,
        message: parsed.error.issues.map((e: { message: string }) => e.message).join(", "),
      });
      continue;
    }

    const normName = parsed.data.name;
    const normInisial = parsed.data.inisial;

    if (seenNames.has(normName.toLowerCase())) {
      duplicateConflicts.push({
        row: rowNum,
        key: normName,
        field: "name",
        message: "Nama Pemasok terduplikasi di dalam file",
      });
      continue;
    }
    if (seenInitials.has(normInisial.toLowerCase())) {
      duplicateConflicts.push({
        row: rowNum,
        key: normInisial,
        field: "inisial",
        message: "Inisial Pemasok terduplikasi di dalam file",
      });
      continue;
    }

    seenNames.add(normName.toLowerCase());
    seenInitials.add(normInisial.toLowerCase());

    parsedRows.push({
      rowNumber: rowNum,
      name: normName,
      inisial: normInisial,
      category: parsed.data.category,
    });
  }

  // 3. Process database inserts inside transaction
  const result = await db.transaction(async (tx) => {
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
      name: string;
      inisial: string;
      categoryId: string;
      categoryName: string;
    }> = [];

    if (parsedRows.length > 0) {
      const namesToCheck = parsedRows.map((r) => r.name);
      const initialsToCheck = parsedRows.map((r) => r.inisial);

      const existingList = await tx
        .select()
        .from(suppliers)
        .where(
          and(
            eq(suppliers.isActive, true),
            or(inArray(suppliers.name, namesToCheck), inArray(suppliers.inisial, initialsToCheck)),
          ),
        );

      const existingNames = new Set(existingList.map((s) => s.name.toUpperCase()));
      const existingInitials = new Set(existingList.map((s) => s.inisial.toUpperCase()));

      for (const row of parsedRows) {
        if (existingNames.has(row.name)) {
          dbConflictsDuplicate.push({
            row: row.rowNumber,
            key: row.name,
            field: "name",
            message: "Pemasok sudah pernah ditambahkan",
          });
          continue;
        }
        if (existingInitials.has(row.inisial)) {
          dbConflictsDuplicate.push({
            row: row.rowNumber,
            key: row.inisial,
            field: "inisial",
            message: "Inisial Pemasok sudah tersimpan",
          });
          continue;
        }

        const category = await findCategoryByTypeAndNameOrId("supplier", row.category, tx);
        if (!category || !category.id) {
          dbConflictsValidation.push({
            row: row.rowNumber,
            key: row.name,
            field: "category",
            message: `Kategori Pemasok "${row.category}" tidak ditemukan`,
          });
          continue;
        }

        rowsToInsert.push({
          rowNumber: row.rowNumber,
          name: row.name,
          inisial: row.inisial,
          categoryId: category.id,
          categoryName: category.name,
        });
      }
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
    if (rowsToInsert.length > 0) {
      const codeStr = await getNextSupplierCode(tx);
      const startNumMatch = codeStr.match(/^SUPP(\d{4})$/i);
      let startNum = startNumMatch && startNumMatch[1] ? parseInt(startNumMatch[1], 10) : 1;

      for (const row of rowsToInsert) {
        const nextCode = `SUPP${String(startNum++).padStart(4, "0")}`;
        const newSupplier = await insertSupplier(
          {
            code: nextCode,
            name: row.name,
            inisial: row.inisial,
            categoryId: row.categoryId,
          },
          tx,
        );

        // Audit log per supplier insert
        await auditService.log(tx, {
          userId: actorId,
          module: "master_data",
          entityType: "supplier",
          entityId: newSupplier.id ?? "",
          action: "create",
          beforeState: null,
          afterState: {
            id: newSupplier.id,
            code: newSupplier.code,
            name: newSupplier.name,
            inisial: newSupplier.inisial,
            category: row.categoryName,
            is_active: newSupplier.isActive,
          },
          ipAddress,
        });

        imported++;
      }
    }

    return {
      imported,
      skipped: 0,
      conflicts: [],
    };
  });

  await invalidateCacheNamespace("mdcache:suppliers:*");

  return result;
}
