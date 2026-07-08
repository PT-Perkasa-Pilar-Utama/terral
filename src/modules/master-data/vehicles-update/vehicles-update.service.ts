import { db } from "@/db/client";
import {
  findVehicleById,
  findVehicleByPlate,
  findCategoryByTypeAndNameOrId,
  findSupplierById,
  updateVehicle,
} from "../master-data.repository";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
  UnprocessableEntityError,
} from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";
import type { vehiclesUpdateRequest } from "./vehicles-update.schema";
import type { Vehicle } from "../master-data.schema";

export type VehiclesUpdateServiceInput = {
  id: string;
  payload: vehiclesUpdateRequest;
  actorId: string;
  ipAddress: string | null;
};

export async function vehiclesUpdateService(input: VehiclesUpdateServiceInput): Promise<Vehicle> {
  const { id, payload, actorId, ipAddress } = input;

  const result = await db.transaction(async (tx) => {
    // 1. Verify existence
    const current = await findVehicleById(id, tx);
    if (!current) {
      throw new NotFoundError("Kendaraan tidak ditemukan");
    }

    const patch: {
      plateNumber?: string;
      vehicleType?: "internal" | "external";
      vehicleCategoryId?: string;
      length?: number | null;
      width?: number | null;
      height?: number | null;
      volume?: string | null;
      supplierId?: string | null;
      capacity?: string | null;
    } = {};

    if (payload.plate_number !== undefined) {
      const upperPlate = payload.plate_number.toUpperCase();
      const existing = await findVehicleByPlate(upperPlate, tx);
      if (existing && existing.id !== id) {
        throw new ConflictError("DUPLICATE_VEHICLE_PLATE", "Nomor plat kendaraan sudah terdaftar");
      }
      patch.plateNumber = upperPlate;
    }

    if (payload.vehicle_type !== undefined) {
      patch.vehicleType = payload.vehicle_type;
    }

    let categoryName = current.category;
    if (payload.vehicle_category !== undefined) {
      const category = await findCategoryByTypeAndNameOrId("vehicle", payload.vehicle_category, tx);
      if (!category || !category.id) {
        throw new ValidationError(
          `Kategori kendaraan "${payload.vehicle_category}" tidak ditemukan`,
        );
      }
      patch.vehicleCategoryId = category.id;
      categoryName = category.name;
    }

    if (payload.capacity !== undefined) {
      patch.capacity = payload.capacity;
    }

    const targetType = patch.vehicleType ?? current.vehicleType;

    if (payload.length_cm !== undefined) patch.length = payload.length_cm;
    if (payload.width_cm !== undefined) patch.width = payload.width_cm;
    if (payload.height_cm !== undefined) patch.height = payload.height_cm;

    const finalLength = patch.length !== undefined ? patch.length : current.length;
    const finalWidth = patch.width !== undefined ? patch.width : current.width;
    const finalHeight = patch.height !== undefined ? patch.height : current.height;

    if (finalLength && finalWidth && finalHeight) {
      const volVal = (finalLength * finalWidth * finalHeight) / 1000000;
      patch.volume = volVal.toFixed(3);
    } else if (
      payload.length_cm === null ||
      payload.width_cm === null ||
      payload.height_cm === null
    ) {
      patch.volume = null;
    }

    let finalSupplierName = current.supplierName;

    if (payload.supplier_id !== undefined) {
      if (targetType === "external") {
        if (!payload.supplier_id) {
          throw new UnprocessableEntityError(
            "MISSING_SUPPLIER",
            "Pemasok wajib diisi untuk kendaraan eksternal",
          );
        }
        const supplier = await findSupplierById(payload.supplier_id, tx);
        if (!supplier) {
          throw new ValidationError(`Pemasok dengan ID "${payload.supplier_id}" tidak ditemukan`);
        }
        patch.supplierId = supplier.id;
        finalSupplierName = supplier.name;
      } else {
        if (payload.supplier_id) {
          throw new UnprocessableEntityError(
            "MISSING_SUPPLIER",
            "Pemasok tidak boleh diisi untuk kendaraan internal",
          );
        }
        patch.supplierId = null;
        finalSupplierName = null;
      }
    } else {
      if (patch.vehicleType === "internal") {
        patch.supplierId = null;
        finalSupplierName = null;
      } else if (patch.vehicleType === "external" && !current.supplierId) {
        throw new UnprocessableEntityError(
          "MISSING_SUPPLIER",
          "Pemasok wajib diisi untuk kendaraan eksternal",
        );
      }
    }

    // 2. Perform update
    const updated = await updateVehicle(id, patch, tx);

    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "vehicle",
      entityId: id,
      action: "update",
      beforeState: {
        id: current.id,
        plate_number: current.plateNumber,
        vehicle_type: current.vehicleType,
        vehicle_category: current.category,
        length_cm: current.length,
        width_cm: current.width,
        height_cm: current.height,
        volume_m3: current.volume ? parseFloat(current.volume) : null,
        supplier_id: current.supplierId,
        supplier_name: current.supplierName,
        capacity: current.capacity,
        is_active: current.isActive,
      },
      afterState: {
        id: updated.id,
        plate_number: updated.plateNumber,
        vehicle_type: updated.vehicleType,
        vehicle_category: categoryName,
        length_cm: updated.length,
        width_cm: updated.width,
        height_cm: updated.height,
        volume_m3: updated.volume ? parseFloat(updated.volume) : null,
        supplier_id: updated.supplierId,
        supplier_name: finalSupplierName,
        capacity: updated.capacity,
        is_active: updated.isActive,
      },
      ipAddress,
    });

    return {
      id: updated.id ?? "",
      plate_number: updated.plateNumber,
      vehicle_type: updated.vehicleType as "internal" | "external",
      vehicle_category: categoryName,
      length_cm: updated.length,
      width_cm: updated.width,
      height_cm: updated.height,
      volume_m3: updated.volume ? parseFloat(updated.volume) : null,
      supplier_id: updated.supplierId,
      supplier_name: finalSupplierName,
      capacity: updated.capacity,
      is_active: updated.isActive,
      created_at: (updated.createdAt ?? new Date()).toISOString(),
      updated_at: (updated.updatedAt ?? new Date()).toISOString(),
    };
  });

  await invalidateCacheNamespace("mdcache:vehicles:*");

  return result;
}
