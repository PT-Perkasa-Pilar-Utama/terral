import { db } from "@/db/client";
import { findMaterialById, deleteMaterial } from "../master-data.repository";
import { NotFoundError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";

import { invalidateCacheNamespace } from "@/lib/cache";

export type MaterialsDeleteServiceInput = {
  id: string;
  actorId: string;
  ipAddress: string | null;
};

export async function materialsDeleteService(
  input: MaterialsDeleteServiceInput,
): Promise<{ id: string; is_active: false }> {
  const { id, actorId, ipAddress } = input;

  const result = await db.transaction(async (tx): Promise<{ id: string; is_active: false }> => {
    // 1. Fetch material to verify existence
    const material = await findMaterialById(id, tx);
    if (!material) {
      throw new NotFoundError("Barang dan Jasa tidak ditemukan");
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

    return {
      id,
      is_active: false,
    };
  });

  await invalidateCacheNamespace("mdcache:materials:*");

  return result;
}
