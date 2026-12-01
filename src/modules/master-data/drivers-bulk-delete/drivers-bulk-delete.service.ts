import { db } from "@/db/client";
import { findDriverById, deleteDriver } from "../master-data.repository";
import { NotFoundError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCascadeCache } from "@/lib/cache";

export type DriversBulkDeleteServiceInput = {
  ids: string[];
  actorId: string;
  ipAddress: string | null;
};

export type DriversBulkDeleteServiceResult = {
  count: number;
  ids: string[];
};

export async function driversBulkDeleteService(
  input: DriversBulkDeleteServiceInput,
): Promise<DriversBulkDeleteServiceResult> {
  const { ids, actorId, ipAddress } = input;
  const uniqueIds = Array.from(new Set(ids));

  if (uniqueIds.length === 0) {
    return { count: 0, ids: [] };
  }

  await db.transaction(async (tx) => {
    for (const id of uniqueIds) {
      // 1. Verify existence and active status
      const driver = await findDriverById(id, tx);
      if (!driver || !driver.isActive) {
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
          id: driver.id,
          code: driver.code,
          name: driver.name,
          id_card_number: driver.idCardNumber,
          driver_license_number: driver.driverLicenseNumber,
          phone: driver.phone,
          is_active: driver.isActive,
        },
        afterState: null,
        ipAddress,
      });
    }
  });

  try {
    await invalidateCascadeCache("drivers");
  } catch {
    // Fail-silent
  }

  return {
    count: uniqueIds.length,
    ids: uniqueIds,
  };
}
