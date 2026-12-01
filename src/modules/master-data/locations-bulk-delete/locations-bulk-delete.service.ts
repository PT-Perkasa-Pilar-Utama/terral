import { db } from "@/db/client";
import { findLocationById, deleteLocation } from "../master-data.repository";
import { NotFoundError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCascadeCache } from "@/lib/cache";

export type LocationsBulkDeleteServiceInput = {
  ids: string[];
  actorId: string;
  ipAddress: string | null;
};

export type LocationsBulkDeleteServiceResult = {
  count: number;
  ids: string[];
};

export async function locationsBulkDeleteService(
  input: LocationsBulkDeleteServiceInput,
): Promise<LocationsBulkDeleteServiceResult> {
  const { ids, actorId, ipAddress } = input;
  const uniqueIds = Array.from(new Set(ids));

  if (uniqueIds.length === 0) {
    return { count: 0, ids: [] };
  }

  await db.transaction(async (tx) => {
    for (const id of uniqueIds) {
      // 1. Verify existence and active status
      const location = await findLocationById(id, tx);
      if (!location || !location.isActive) {
        throw new NotFoundError("Lokasi tidak ditemukan");
      }

      // 2. Perform soft delete
      await deleteLocation(id, tx);

      // 3. Write audit log
      await auditService.log(tx, {
        userId: actorId,
        module: "master_data",
        entityType: "location",
        entityId: id,
        action: "delete",
        beforeState: {
          id: location.id,
          code: location.code,
          name: location.name,
          type: location.type,
          is_active: location.isActive,
        },
        afterState: null,
        ipAddress,
      });
    }
  });

  try {
    await invalidateCascadeCache("locations");
  } catch {
    // Fail-silent
  }

  return {
    count: uniqueIds.length,
    ids: uniqueIds,
  };
}
