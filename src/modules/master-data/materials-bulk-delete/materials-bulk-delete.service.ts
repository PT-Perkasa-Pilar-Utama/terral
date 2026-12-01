import { db } from "@/db/client";
import { findMaterialById, deleteMaterial } from "../master-data.repository";
import { NotFoundError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCascadeCache } from "@/lib/cache";

export type MaterialsBulkDeleteServiceInput = {
  ids: string[];
  actorId: string;
  ipAddress: string | null;
};

export type MaterialsBulkDeleteServiceResult = {
  count: number;
  ids: string[];
};

export async function materialsBulkDeleteService(
  input: MaterialsBulkDeleteServiceInput,
): Promise<MaterialsBulkDeleteServiceResult> {
  const { ids, actorId, ipAddress } = input;
  const uniqueIds = Array.from(new Set(ids));

  if (uniqueIds.length === 0) {
    return { count: 0, ids: [] };
  }

  await db.transaction(async (tx) => {
    for (const id of uniqueIds) {
      // 1. Verify existence and active status
      const material = await findMaterialById(id, tx);
      if (!material || !material.isActive) {
        throw new NotFoundError("Material tidak ditemukan");
      }

      // 2. Perform soft delete
      const deleted = await deleteMaterial(id, tx);

      // 3. Write audit log
      await auditService.log(tx, {
        userId: actorId,
        module: "master_data",
        entityType: "material",
        entityId: id,
        action: "delete",
        beforeState: {
          id,
          is_active: material.isActive,
          code: material.code,
        },
        afterState: {
          code: deleted.code,
        },
        ipAddress,
      });
    }
  });

  try {
    await invalidateCascadeCache("materials");
  } catch {
    // Fail-silent
  }

  return {
    count: uniqueIds.length,
    ids: uniqueIds,
  };
}
