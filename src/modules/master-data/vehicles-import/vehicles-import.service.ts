import { db } from "@/db/client";
import {
  findCategoryByTypeAndNameOrId,
  findSupplierByName,
  findVehicleByPlate,
  insertVehicle,
} from "../master-data.repository";
import { parseExcel, InvalidImportDataError, BadRequestError } from "../bulk/bulk.utils";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";
import { vehicleCreateSchema } from "../master-data.schema";

export type VehiclesImportServiceInput = {
  fileBuffer: Buffer;
  actorId: string;
  ipAddress: string | null;
};

function mapExcelTypeToEnum(val: string): "internal" | "external" | null {
  const v = val.trim().toLowerCase();
  if (v === "internal") return "internal";
  if (v === "external") return "external";
  return null;
}

export async function vehiclesImportService(
  input: VehiclesImportServiceInput,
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
    plateNumber: string;
    vehicleType: "internal" | "external";
    vehicleCategory: string;
    capacity: string | null;
    lengthCm: number | null;
    widthCm: number | null;
    heightCm: number | null;
    supplierName: string | null;
  }> = [];

  const validationConflicts: Array<{ row: number; key: string; field?: string; message: string }> =
    [];
  const duplicateConflicts: Array<{ row: number; key: string; field?: string; message: string }> =
    [];

  const seenPlates = new Set<string>();

  for (const raw of rawRows) {
    const rowNum = Number(raw._rowNumber);
    const rawPlate = typeof raw["Nopol Kendaraan"] === "string" ? raw["Nopol Kendaraan"] : "";
    const rawType = typeof raw["Tipe Kendaraan"] === "string" ? raw["Tipe Kendaraan"] : "";
    const rawCategory =
      typeof raw["Kategori Kendaraan"] === "string" ? raw["Kategori Kendaraan"] : "";
    const rawCapacity = typeof raw["Kapasitas (ton)"] === "string" ? raw["Kapasitas (ton)"] : "";
    const rawLength = typeof raw["Panjang (cm)"] === "string" ? raw["Panjang (cm)"] : "";
    const rawWidth = typeof raw["Lebar (cm)"] === "string" ? raw["Lebar (cm)"] : "";
    const rawHeight = typeof raw["Tinggi (cm)"] === "string" ? raw["Tinggi (cm)"] : "";
    const rawSupplierName = typeof raw["Nama Pemasok"] === "string" ? raw["Nama Pemasok"] : "";

    const type = mapExcelTypeToEnum(rawType);
    if (!type) {
      validationConflicts.push({
        row: rowNum,
        key: rawPlate || `Baris ${rowNum}`,
        field: "vehicle_type",
        message: "Tipe kendaraan harus 'internal' atau 'external'",
      });
      continue;
    }

    const payload: Record<string, unknown> = {
      plate_number: rawPlate,
      vehicle_type: type,
      vehicle_category: rawCategory,
      capacity: rawCapacity || null,
    };

    if (rawLength) payload.length_cm = parseInt(rawLength, 10);
    if (rawWidth) payload.width_cm = parseInt(rawWidth, 10);
    if (rawHeight) payload.height_cm = parseInt(rawHeight, 10);

    const parsed = vehicleCreateSchema.safeParse(payload);
    if (!parsed.success) {
      validationConflicts.push({
        row: rowNum,
        key: rawPlate || `Baris ${rowNum}`,
        message: parsed.error.issues.map((e: { message: string }) => e.message).join(", "),
      });
      continue;
    }

    // Apply exact business check for external vehicle requiring supplier
    if (type === "external" && !rawSupplierName.trim()) {
      validationConflicts.push({
        row: rowNum,
        key: parsed.data.plate_number,
        field: "supplier_id",
        message: "Pemasok wajib diisi untuk kendaraan eksternal",
      });
      continue;
    }

    if (type === "internal" && rawSupplierName.trim()) {
      validationConflicts.push({
        row: rowNum,
        key: parsed.data.plate_number,
        field: "supplier_id",
        message: "Pemasok tidak boleh diisi untuk kendaraan internal",
      });
      continue;
    }

    const normPlate = parsed.data.plate_number;

    if (seenPlates.has(normPlate.toLowerCase())) {
      duplicateConflicts.push({
        row: rowNum,
        key: normPlate,
        field: "plate_number",
        message: "Nopol Kendaraan terduplikasi di dalam file",
      });
      continue;
    }
    seenPlates.add(normPlate.toLowerCase());

    parsedRows.push({
      rowNumber: rowNum,
      plateNumber: normPlate,
      vehicleType: type,
      vehicleCategory: rawCategory,
      capacity: parsed.data.capacity || null,
      lengthCm: parsed.data.length_cm || null,
      widthCm: parsed.data.width_cm || null,
      heightCm: parsed.data.height_cm || null,
      supplierName: type === "external" ? rawSupplierName.trim() : null,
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
      // Enforce unique plate number in database
      const existing = await findVehicleByPlate(row.plateNumber, tx);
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
          id: newVehicle.id,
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
