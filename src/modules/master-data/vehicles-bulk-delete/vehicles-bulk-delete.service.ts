import { db } from "@/db/client";
import { findVehicleById, deleteVehicle } from "../master-data.repository";
import { NotFoundError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCascadeCache } from "@/lib/cache";

export type VehiclesBulkDeleteServiceInput = {
  ids: string[];
  actorId: string;
  ipAddress: string | null;
};

export type VehiclesBulkDeleteServiceResult = {
  count: number;
  ids: string[];
};

export async function vehiclesBulkDeleteService(
  input: VehiclesBulkDeleteServiceInput,
): Promise<VehiclesBulkDeleteServiceResult> {
  const { ids, actorId, ipAddress } = input;
  const uniqueIds = Array.from(new Set(ids));

  if (uniqueIds.length === 0) {
    return { count: 0, ids: [] };
  }

  await db.transaction(async (tx) => {
    for (const id of uniqueIds) {
      // 1. Verify existence and active status
      const vehicle = await findVehicleById(id, tx);
      if (!vehicle || !vehicle.isActive) {
        throw new NotFoundError("Kendaraan tidak ditemukan");
      }

      // 2. Perform soft delete
      await deleteVehicle(id, tx);

      // 3. Write audit log
      await auditService.log(tx, {
        userId: actorId,
        module: "master_data",
        entityType: "vehicle",
        entityId: id,
        action: "delete",
        beforeState: {
          id: vehicle.id,
          plate_number: vehicle.plateNumber,
          vehicle_type: vehicle.vehicleType,
          vehicle_category: vehicle.category,
          length_cm: vehicle.length,
          width_cm: vehicle.width,
          height_cm: vehicle.height,
          volume_m3: vehicle.volume ? parseFloat(vehicle.volume) : null,
          supplier_id: vehicle.supplierId,
          supplier_name: vehicle.supplierName,
          capacity: vehicle.capacity,
          is_active: vehicle.isActive,
        },
        afterState: null,
        ipAddress,
      });
    }
  });

  try {
    await invalidateCascadeCache("vehicles");
  } catch {
    // Fail-silent
  }

  return {
    count: uniqueIds.length,
    ids: uniqueIds,
  };
}
