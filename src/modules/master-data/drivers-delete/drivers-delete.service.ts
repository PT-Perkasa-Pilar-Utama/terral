import { db } from "@/db/client";
import { findDriverById, deleteDriver } from "../master-data.repository";
import { NotFoundError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";

export type DriversDeleteServiceInput = {
  id: string;
  actorId: string;
  ipAddress: string | null;
};

export async function driversDeleteService(
  input: DriversDeleteServiceInput,
): Promise<{ success: boolean; data: { id: string; is_active: boolean } }> {
  const { id, actorId, ipAddress } = input;

  await db.transaction(async (tx) => {
    // 1. Verify existence
    const current = await findDriverById(id, tx);
    if (!current || !current.isActive) {
      throw new NotFoundError("Sopir tidak ditemukan");
    }

    // 2. Perform soft delete
    await deleteDriver(id, tx);

    // 3. Write audit log
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "driver",
      entityId: id,
      action: "delete",
      beforeState: {
        id: current.id,
        code: current.code,
        name: current.name,
        id_card_number: current.idCardNumber,
        driver_license_number: current.driverLicenseNumber,
        phone: current.phone,
        is_active: current.isActive,
      },
      afterState: null,
      ipAddress,
    });
  });

  await invalidateCacheNamespace("mdcache:drivers:*");

  return {
    success: true,
    data: {
      id,
      is_active: false,
    },
  };
}
