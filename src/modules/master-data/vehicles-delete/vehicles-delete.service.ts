import { db } from "@/db/client";
import { findVehicleById, deleteVehicle } from "../master-data.repository";
import { NotFoundError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";

export type VehiclesDeleteServiceInput = {
  id: string;
  actorId: string;
  ipAddress: string | null;
};

export async function vehiclesDeleteService(
  input: VehiclesDeleteServiceInput,
): Promise<{ success: boolean; data: { id: string; is_active: boolean } }> {
  const { id, actorId, ipAddress } = input;

  await db.transaction(async (tx) => {
    // 1. Verify existence
    const current = await findVehicleById(id, tx);
    if (!current || !current.isActive) {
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
      afterState: null,
      ipAddress,
    });
  });

  await invalidateCacheNamespace("mdcache:vehicles:*");

  return {
    success: true,
    data: {
      id,
      is_active: false,
    },
  };
}
