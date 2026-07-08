import { db } from "@/db/client";
import { findLocationById, deleteLocation } from "../master-data.repository";
import { NotFoundError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";

export type LocationsDeleteServiceInput = {
  id: string;
  actorId: string;
  ipAddress: string | null;
};

export async function locationsDeleteService(
  input: LocationsDeleteServiceInput,
): Promise<{ success: boolean; data: { id: string; is_active: boolean } }> {
  const { id, actorId, ipAddress } = input;

  await db.transaction(async (tx) => {
    // 1. Verify existence
    const current = await findLocationById(id, tx);
    if (!current || !current.isActive) {
      throw new NotFoundError("Lokasi tidak ditemukan");
    }

    // 2. Perform soft delete (updates code, name with suffix and sets isActive = false)
    await deleteLocation(id, tx);

    // 3. Write audit log
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "location",
      entityId: id,
      action: "delete",
      beforeState: {
        id: current.id,
        code: current.code,
        name: current.name,
        type: current.type,
        is_active: current.isActive,
      },
      afterState: null,
      ipAddress,
    });
  });

  await invalidateCacheNamespace("mdcache:locations:*");

  return {
    success: true,
    data: {
      id,
      is_active: false,
    },
  };
}
