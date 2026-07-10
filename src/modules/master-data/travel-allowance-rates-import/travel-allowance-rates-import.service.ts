import { db } from "@/db/client";
import { travelAllowanceRates, locations, categories } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { insertTravelAllowanceRate } from "../master-data.repository";
import { parseExcel, InvalidImportDataError, BadRequestError } from "../bulk/bulk.utils";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";

export type TravelAllowanceRatesImportServiceInput = {
  fileBuffer: Buffer;
  actorId: string;
  ipAddress: string | null;
};

export async function travelAllowanceRatesImportService(
  input: TravelAllowanceRatesImportServiceInput,
): Promise<{ imported: number; skipped: number; conflicts: unknown[] }> {
  const { fileBuffer, actorId, ipAddress } = input;

  // 1. Parse Excel data
  const rawRows = await parseExcel(fileBuffer);
  if (rawRows.length === 0) {
    throw new BadRequestError("INVALID_FILE_FORMAT", "File import kosong atau tidak valid");
  }

  const parsedRows: Array<{
    rowNumber: number;
    originName: string;
    destinationName: string;
    vehicleCategory: string;
    amount: number;
  }> = [];

  const validationConflicts: Array<{ row: number; key: string; field?: string; message: string }> =
    [];
  const duplicateConflicts: Array<{ row: number; key: string; field?: string; message: string }> =
    [];

  // Keep track of composite key to prevent duplicates in the same file
  const seenTriples = new Set<string>();

  for (const raw of rawRows) {
    const rowNum = Number(raw._rowNumber);
    const originName = typeof raw["Nama Asal"] === "string" ? raw["Nama Asal"].trim() : "";
    const destinationName = typeof raw["Nama Tujuan"] === "string" ? raw["Nama Tujuan"].trim() : "";
    const vehicleCategory =
      typeof raw["Kategori Kendaraan"] === "string" ? raw["Kategori Kendaraan"].trim() : "";
    const rawAmount =
      typeof raw["Nominal Uang Jalan"] === "string" ? raw["Nominal Uang Jalan"].trim() : "";

    const amountNum = parseInt(rawAmount, 10);

    if (!originName) {
      validationConflicts.push({
        row: rowNum,
        key: `Baris ${rowNum}`,
        field: "originName",
        message: "Nama Asal wajib diisi",
      });
      continue;
    }
    if (!destinationName) {
      validationConflicts.push({
        row: rowNum,
        key: `Baris ${rowNum}`,
        field: "destinationName",
        message: "Nama Tujuan wajib diisi",
      });
      continue;
    }
    if (originName.toUpperCase() === destinationName.toUpperCase()) {
      validationConflicts.push({
        row: rowNum,
        key: `${originName} - ${destinationName}`,
        field: "destinationName",
        message: "Lokasi Asal dan Lokasi Tujuan harus berbeda",
      });
      continue;
    }
    if (isNaN(amountNum) || amountNum < 0) {
      validationConflicts.push({
        row: rowNum,
        key: `Baris ${rowNum}`,
        field: "amount",
        message: "Nominal uang jalan harus bernilai positif",
      });
      continue;
    }

    const tripleKey = `${originName.toUpperCase()}::${destinationName.toUpperCase()}::${vehicleCategory.toUpperCase()}`;
    if (seenTriples.has(tripleKey)) {
      duplicateConflicts.push({
        row: rowNum,
        key: `${originName} -> ${destinationName} (${vehicleCategory})`,
        field: "tripleKey",
        message: "Aturan tarif uang jalan terduplikasi di dalam file",
      });
      continue;
    }
    seenTriples.add(tripleKey);

    parsedRows.push({
      rowNumber: rowNum,
      originName: originName.toUpperCase(),
      destinationName: destinationName.toUpperCase(),
      vehicleCategory,
      amount: amountNum,
    });
  }

  // 3. Resolve names to IDs & Check DB duplicates inside transaction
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
      originLocationId: string;
      destinationLocationId: string;
      vehicleCategoryId: string;
      amount: number;
      originName: string;
      destinationName: string;
      vehicleCategoryName: string;
    }> = [];

    // Cache to minimize DB calls during the loop
    const locationsCache = new Map<string, string>(); // UpperCase Name -> ID
    const categoriesCache = new Map<string, string>(); // UpperCase Name -> ID

    for (const row of parsedRows) {
      let originId = locationsCache.get(row.originName);
      if (!originId) {
        const [loc] = await tx
          .select({ id: locations.id })
          .from(locations)
          .where(and(eq(locations.name, row.originName), eq(locations.isActive, true)))
          .limit(1);
        if (!loc) {
          dbConflictsValidation.push({
            row: row.rowNumber,
            key: row.originName,
            field: "origin_location_id",
            message: `Lokasi Asal "${row.originName}" tidak ditemukan`,
          });
          continue;
        }
        originId = loc.id as string;
        locationsCache.set(row.originName, loc.id as string);
      }

      let destId = locationsCache.get(row.destinationName);
      if (!destId) {
        const [loc] = await tx
          .select({ id: locations.id })
          .from(locations)
          .where(and(eq(locations.name, row.destinationName), eq(locations.isActive, true)))
          .limit(1);
        if (!loc) {
          dbConflictsValidation.push({
            row: row.rowNumber,
            key: row.destinationName,
            field: "destination_location_id",
            message: `Lokasi Tujuan "${row.destinationName}" tidak ditemukan`,
          });
          continue;
        }
        destId = loc.id as string;
        locationsCache.set(row.destinationName, loc.id as string);
      }

      const catCacheKey = row.vehicleCategory.toUpperCase();
      let catId = categoriesCache.get(catCacheKey);
      if (!catId) {
        const [cat] = await tx
          .select({ id: categories.id, name: categories.name })
          .from(categories)
          .where(
            and(
              eq(categories.type, "vehicle"),
              eq(categories.name, row.vehicleCategory),
              eq(categories.isActive, true),
            ),
          )
          .limit(1);
        if (!cat) {
          dbConflictsValidation.push({
            row: row.rowNumber,
            key: row.vehicleCategory,
            field: "vehicle_category",
            message: `Kategori Kendaraan "${row.vehicleCategory}" tidak ditemukan`,
          });
          continue;
        }
        catId = cat.id as string;
        categoriesCache.set(catCacheKey, cat.id as string);
      }

      // Check DB duplication
      const [existing] = await tx
        .select()
        .from(travelAllowanceRates)
        .where(
          and(
            eq(travelAllowanceRates.originLocationId, originId),
            eq(travelAllowanceRates.destinationLocationId, destId),
            eq(travelAllowanceRates.vehicleCategoryId, catId),
            eq(travelAllowanceRates.isActive, true),
          ),
        )
        .limit(1);

      if (existing) {
        dbConflictsDuplicate.push({
          row: row.rowNumber,
          key: `${row.originName} -> ${row.destinationName} (${row.vehicleCategory})`,
          field: "tripleKey",
          message:
            "Aturan tarif uang jalan aktif untuk rute dan kategori kendaraan ini sudah terdaftar",
        });
        continue;
      }

      rowsToInsert.push({
        rowNumber: row.rowNumber,
        originLocationId: originId,
        destinationLocationId: destId,
        vehicleCategoryId: catId,
        amount: row.amount,
        originName: row.originName,
        destinationName: row.destinationName,
        vehicleCategoryName: row.vehicleCategory,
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
      const newRate = await insertTravelAllowanceRate(
        {
          originLocationId: row.originLocationId,
          destinationLocationId: row.destinationLocationId,
          vehicleCategoryId: row.vehicleCategoryId,
          amount: row.amount.toString(),
          currency: "IDR",
        },
        tx,
      );

      // Audit log per travel allowance rate insert
      await auditService.log(tx, {
        userId: actorId,
        module: "master_data",
        entityType: "travel_allowance_rate",
        entityId: newRate.id ?? "",
        action: "create",
        beforeState: null,
        afterState: {
          id: newRate.id,
          origin_location: {
            id: row.originLocationId,
            name: row.originName,
          },
          destination_location: {
            id: row.destinationLocationId,
            name: row.destinationName,
          },
          vehicle_category: row.vehicleCategoryName,
          amount: newRate.amount,
          currency: newRate.currency,
          is_active: newRate.isActive,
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

  await invalidateCacheNamespace("mdcache:travel-allowance-rates:*");

  return result;
}
