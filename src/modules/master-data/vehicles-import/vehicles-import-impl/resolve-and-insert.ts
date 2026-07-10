import { db } from "@/db/client";
import {
  findCategoryByTypeAndNameOrId,
  findSupplierByName,
  findVehicleByPlateIncludingInactive,
  insertVehicle,
} from "../../master-data.repository";
import { InvalidImportDataError, mergeAndSortConflicts } from "../../bulk/bulk.utils";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";
import type { VehiclesImportServiceInput } from "./types";
import { parseAndValidateVehicles } from "./parse-and-validate";

export async function vehiclesImportService(
  input: VehiclesImportServiceInput,
): Promise<{ imported: number; skipped: number; conflicts: unknown[] }> {
  const { fileBuffer, actorId, ipAddress } = input;

  const validationConflicts: Array<{ row: number; key: string; field?: string; message: string }> =
    [];
  const duplicateConflicts: Array<{ row: number; key: string; field?: string; message: string }> =
    [];

  // 1 & 2. Parse and Validate
  const parsedRows = await parseAndValidateVehicles(
    fileBuffer,
    validationConflicts,
    duplicateConflicts,
  );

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
      plateNumber: string;
      vehicleType: "internal" | "external";
      vehicleCategoryId: string;
      vehicleCategoryName: string;
      capacity: string | null;
      lengthCm: number | null;
      widthCm: number | null;
      heightCm: number | null;
      supplierId: string | null;
      supplierName: string | null;
    }> = [];

    const categoriesCache = new Map<string, string>(); // Name -> ID
    const suppliersCache = new Map<string, { id: string; name: string }>(); // Name -> {id, name}

    for (const row of parsedRows) {
      // Enforce unique plate number in database (including inactive rows to prevent unique index constraint violation)
      const existing = await findVehicleByPlateIncludingInactive(row.plateNumber, tx);
      if (existing) {
        dbConflictsDuplicate.push({
          row: row.rowNumber,
          key: row.plateNumber,
          field: "plate_number",
          message: "Nomor plat kendaraan sudah terdaftar",
        });
        continue;
      }

      // Resolve category
      let categoryId = categoriesCache.get(row.vehicleCategory.toUpperCase());
      let categoryName = row.vehicleCategory;
      if (!categoryId) {
        const cat = await findCategoryByTypeAndNameOrId("vehicle", row.vehicleCategory, tx);
        if (!cat || !cat.id) {
          dbConflictsValidation.push({
            row: row.rowNumber,
            key: row.plateNumber,
            field: "vehicle_category",
            message: `Kategori kendaraan "${row.vehicleCategory}" tidak ditemukan`,
          });
          continue;
        }
        categoryId = cat.id;
        categoryName = cat.name;
        categoriesCache.set(row.vehicleCategory.toUpperCase(), cat.id);
      }

      // Resolve supplier if external
      let supplierId: string | null = null;
      let resolvedSupplierName: string | null = null;

      if (row.vehicleType === "external" && row.supplierName) {
        const cachedSupp = suppliersCache.get(row.supplierName.toUpperCase());
        if (cachedSupp) {
          supplierId = cachedSupp.id;
          resolvedSupplierName = cachedSupp.name;
        } else {
          const supp = await findSupplierByName(row.supplierName, tx);
          if (!supp || !supp.id) {
            dbConflictsValidation.push({
              row: row.rowNumber,
              key: row.plateNumber,
              field: "supplier_id",
              message: `Pemasok dengan nama "${row.supplierName}" tidak ditemukan`,
            });
            continue;
          }
          supplierId = supp.id;
          resolvedSupplierName = supp.name;
          suppliersCache.set(row.supplierName.toUpperCase(), { id: supp.id, name: supp.name });
        }
      }

      rowsToInsert.push({
        rowNumber: row.rowNumber,
        plateNumber: row.plateNumber,
        vehicleType: row.vehicleType,
        vehicleCategoryId: categoryId,
        vehicleCategoryName: categoryName,
        capacity: row.capacity,
        lengthCm: row.lengthCm,
        widthCm: row.widthCm,
        heightCm: row.heightCm,
        supplierId,
        supplierName: resolvedSupplierName,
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
      // Compute volume_m3 server-side on import: length * width * height / 1,000,000
      let volume: string | null = null;
      if (row.lengthCm && row.widthCm && row.heightCm) {
        const volumeM3 = (row.lengthCm * row.widthCm * row.heightCm) / 1000000;
        volume = volumeM3.toFixed(3);
      }

      const newVehicle = await insertVehicle(
        {
          plateNumber: row.plateNumber,
          vehicleType: row.vehicleType,
          vehicleCategoryId: row.vehicleCategoryId,
          length: row.lengthCm,
          width: row.widthCm,
          height: row.heightCm,
          volume,
          supplierId: row.supplierId,
          capacity: row.capacity,
        },
        tx,
      );

      // Audit log per vehicle insert
      await auditService.log(tx, {
        userId: actorId,
        module: "master_data",
        entityType: "vehicle",
        entityId: newVehicle.id ?? "",
        action: "create",
        beforeState: null,
        afterState: {
          id: newVehicle.id ?? "",
          plate_number: newVehicle.plateNumber,
          vehicle_type: newVehicle.vehicleType,
          vehicle_category: row.vehicleCategoryName,
          length_cm: newVehicle.length,
          width_cm: newVehicle.width,
          height_cm: newVehicle.height,
          volume_m3: newVehicle.volume ? parseFloat(newVehicle.volume) : null,
          supplier_id: newVehicle.supplierId,
          supplier_name: row.supplierName,
          capacity: newVehicle.capacity,
          is_active: newVehicle.isActive,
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

  await invalidateCacheNamespace("mdcache:vehicles:*");

  return result;
}
