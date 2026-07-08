import { db } from "@/db/client";
import {
  findCategoryByTypeAndNameOrId,
  findSupplierById,
  findVehicleByPlate,
  insertVehicle,
} from "../master-data.repository";
import { ConflictError, ValidationError, UnprocessableEntityError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";
import type { vehiclesCreateRequest } from "./vehicles-create.schema";
import type { Vehicle } from "../master-data.schema";

export type VehiclesCreateServiceInput = {
  payload: vehiclesCreateRequest;
  actorId: string;
  ipAddress: string | null;
};

export async function vehiclesCreateService(input: VehiclesCreateServiceInput): Promise<Vehicle> {
  const { payload, actorId, ipAddress } = input;

  const result = await db.transaction(async (tx) => {
    // 1. Enforce unique plate number
    const upperPlate = payload.plate_number.toUpperCase();
    const existingPlate = await findVehicleByPlate(upperPlate, tx);
    if (existingPlate) {
      throw new ConflictError("DUPLICATE_VEHICLE_PLATE", "Nomor plat kendaraan sudah terdaftar");
    }

    // 2. Resolve vehicle category
    const category = await findCategoryByTypeAndNameOrId("vehicle", payload.vehicle_category, tx);
    if (!category || !category.id) {
      throw new ValidationError(`Kategori kendaraan "${payload.vehicle_category}" tidak ditemukan`);
    }

    // 3. Enforce supplier rules per vehicle type
    let supplierId: string | null = null;
    let supplierName: string | null = null;

    if (payload.vehicle_type === "external") {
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
      supplierId = supplier.id;
      supplierName = supplier.name;
    } else {
      if (payload.supplier_id) {
        throw new UnprocessableEntityError(
          "MISSING_SUPPLIER",
          "Pemasok tidak boleh diisi untuk kendaraan internal",
        );
      }
    }

    // 4. Calculate volume server-side
    let volume: string | null = null;
    const { length_cm, width_cm, height_cm } = payload;
    if (length_cm && width_cm && height_cm) {
      const volVal = (length_cm * width_cm * height_cm) / 1000000;
      volume = volVal.toFixed(3);
    }

    // 5. Insert vehicle
    const newVehicle = await insertVehicle(
      {
        plateNumber: upperPlate,
        vehicleType: payload.vehicle_type,
        vehicleCategoryId: category.id,
        length: length_cm || null,
        width: width_cm || null,
        height: height_cm || null,
        volume,
        supplierId,
        capacity: payload.capacity || null,
      },
      tx,
    );

    const vehicleId = newVehicle.id ?? "";

    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "vehicle",
      entityId: vehicleId,
      action: "create",
      beforeState: null,
      afterState: {
        id: vehicleId,
        plate_number: newVehicle.plateNumber,
        vehicle_type: newVehicle.vehicleType,
        vehicle_category: category.name,
        length_cm: newVehicle.length,
        width_cm: newVehicle.width,
        height_cm: newVehicle.height,
        volume_m3: newVehicle.volume ? parseFloat(newVehicle.volume) : null,
        supplier_id: newVehicle.supplierId,
        supplier_name: supplierName,
        capacity: newVehicle.capacity,
        is_active: newVehicle.isActive,
      },
      ipAddress,
    });

    return {
      id: vehicleId,
      plate_number: newVehicle.plateNumber,
      vehicle_type: newVehicle.vehicleType as "internal" | "external",
      vehicle_category: category.name,
      length_cm: newVehicle.length,
      width_cm: newVehicle.width,
      height_cm: newVehicle.height,
      volume_m3: newVehicle.volume ? parseFloat(newVehicle.volume) : null,
      supplier_id: newVehicle.supplierId,
      supplier_name: supplierName,
      capacity: newVehicle.capacity,
      is_active: newVehicle.isActive,
      created_at: (newVehicle.createdAt ?? new Date()).toISOString(),
      updated_at: (newVehicle.updatedAt ?? new Date()).toISOString(),
    };
  });

  await invalidateCacheNamespace("mdcache:vehicles:*");

  return result;
}
