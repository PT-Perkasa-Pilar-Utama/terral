import { db } from "@/db/client";
import {
  findLocationByName,
  findCategoryByTypeAndName,
  findActiveTravelAllowanceRateByTripleKey,
  insertTravelAllowanceRate,
} from "../master-data.repository";
import {
  parseExcel,
  InvalidImportDataError,
  BadRequestError,
  mergeAndSortConflicts,
} from "../bulk/bulk.utils";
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
      originName,
      destinationName,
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
      const originKey = row.originName.toUpperCase();
      let originId = locationsCache.get(originKey);
      if (!originId) {
        const loc = await findLocationByName(row.originName, tx);
        if (!loc) {
          dbConflictsValidation.push({
            row: row.rowNumber,
            key: row.originName,
            field: "origin_location_id",
            message: `Lokasi Asal "${row.originName}" tidak ditemukan`,
          });
          continue;
        }
        originId = loc.id ?? "";
        locationsCache.set(originKey, originId);
      }

      const destKey = row.destinationName.toUpperCase();
      let destId = locationsCache.get(destKey);
      if (!destId) {
        const loc = await findLocationByName(row.destinationName, tx);
        if (!loc) {
          dbConflictsValidation.push({
            row: row.rowNumber,
            key: row.destinationName,
            field: "destination_location_id",
            message: `Lokasi Tujuan "${row.destinationName}" tidak ditemukan`,
          });
          continue;
        }
        destId = loc.id ?? "";
        locationsCache.set(destKey, destId);
      }

      const catCacheKey = row.vehicleCategory.toUpperCase();
      let catId = categoriesCache.get(catCacheKey);
      if (!catId) {
        const cat = await findCategoryByTypeAndName("vehicle", row.vehicleCategory, tx);
        if (!cat) {
          dbConflictsValidation.push({
            row: row.rowNumber,
            key: row.vehicleCategory,
            field: "vehicle_category",
            message: `Kategori Kendaraan "${row.vehicleCategory}" tidak ditemukan`,
          });
          continue;
        }
        catId = cat.id ?? "";
        categoriesCache.set(catCacheKey, catId);
      }

      // Check DB duplication
      const existing = await findActiveTravelAllowanceRateByTripleKey(
        {
          originLocationId: originId,
          destinationLocationId: destId,
          vehicleCategoryId: catId,
        },
        tx,
      );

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

    const allConflicts = mergeAndSortConflicts(
      [...validationConflicts, ...dbConflictsValidation],
      [...duplicateConflicts, ...dbConflictsDuplicate],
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
          id: newRate.id ?? "",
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
