import { db } from "@/db/client";
import {
  findCategoryByTypeAndNameOrId,
  findCustomersByNames,
  getNextCustomerCode,
  insertCustomer,
} from "../master-data.repository";
import { parseExcel, InvalidImportDataError, BadRequestError } from "../bulk/bulk.utils";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";
import { customerCreateSchema } from "../master-data.schema";

export type CustomersImportServiceInput = {
  fileBuffer: Buffer;
  actorId: string;
  ipAddress: string | null;
};

export async function customersImportService(
  input: CustomersImportServiceInput,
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

  // Track names in the uploaded file to detect duplicates within the spreadsheet itself
  const seenNames = new Set<string>();

  for (const raw of rawRows) {
    const rowNum = Number(raw._rowNumber);
    const name = typeof raw["Nama Pelanggan"] === "string" ? raw["Nama Pelanggan"] : "";
    const inisial = typeof raw["Inisial"] === "string" ? raw["Inisial"] : "";
    const category = typeof raw["Kategori"] === "string" ? raw["Kategori"] : "";

    const parsed = customerCreateSchema.safeParse({ name, inisial, category });
    if (!parsed.success) {
      validationConflicts.push({
        row: rowNum,
        key: name || `Baris ${rowNum}`,
        message: parsed.error.issues.map((e: { message: string }) => e.message).join(", "),
      });
      continue;
    }

    const normalizedName = parsed.data.name;
    const normNameLower = normalizedName.toLowerCase();

    if (seenNames.has(normNameLower)) {
      duplicateConflicts.push({
        row: rowNum,
        key: normalizedName,
        field: "name",
        message: "Nama Pelanggan terduplikasi di dalam file",
      });
      continue;
    }
    seenNames.add(normNameLower);

    parsedRows.push({
      rowNumber: rowNum,
      name: normalizedName.toUpperCase(),
      inisial: parsed.data.inisial.toUpperCase(),
      category: parsed.data.category,
    });
  }

  // We do not throw early here! We proceed to check the database for the valid rows,
  // so we can present ALL errors (in-file and in-db) to the user at once.

  // 3. Process database inserts inside transaction
  const result = await db.transaction(async (tx) => {
    // Check database for existing customers with matching names
    const namesToCheck = parsedRows.map((r) => r.name);
    const existingList = await findCustomersByNames(namesToCheck, tx);
    const existingNames = new Set(existingList.map((c) => c.name.toLowerCase()));

    const dbConflictsDuplicate: Array<{
      row: number;
      key: string;
      field?: string;
      message: string;
    }> = [];
    const dbConflictsValidation: Array<{
      row: number;
      key: string;
      field?: string;
      message: string;
    }> = [];
    const rowsToInsert: Array<{
      rowNumber: number;
      name: string;
      inisial: string;
      category: string;
      categoryId: string;
    }> = [];
    for (const row of parsedRows) {
      if (existingNames.has(row.name.toLowerCase())) {
        dbConflictsDuplicate.push({
          row: row.rowNumber,
          key: row.name,
          field: "name",
          message: "Pelanggan dengan nama tersebut sudah terdaftar di sistem",
        });
        continue;
      }
      const category = await findCategoryByTypeAndNameOrId("customer", row.category, tx);
      if (!category || !category.id) {
        dbConflictsValidation.push({
          row: row.rowNumber,
          key: row.name,
          field: "categoryId",
          message: `Kategori "${row.category}" tidak ditemukan`,
        });
        continue;
      }
      rowsToInsert.push({
        rowNumber: row.rowNumber,
        name: row.name,
        inisial: row.inisial,
        category: row.category,
        categoryId: category.id,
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
      const code = await getNextCustomerCode(tx);
      const newCustomer = await insertCustomer(
        {
          code,
          name: row.name,
          inisial: row.inisial,
          categoryId: row.categoryId,
        },
        tx,
      );

      // Audit log per customer insert in the same transaction
      await auditService.log(tx, {
        userId: actorId,
        module: "master_data",
        entityType: "customer",
        entityId: newCustomer.id ?? "",
        action: "create",
        beforeState: null,
        afterState: {
          id: newCustomer.id,
          code: newCustomer.code,
          name: newCustomer.name,
          inisial: newCustomer.inisial,
          category: row.category,
          is_active: newCustomer.isActive,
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

  await invalidateCacheNamespace("mdcache:customers:*");

  return result;
}
