import { db } from "@/db/client";
import { findSupplierById, deleteSupplier } from "../master-data.repository";
import { NotFoundError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";

export type SuppliersDeleteServiceInput = {
  id: string;
  actorId: string;
  ipAddress: string | null;
};

export async function suppliersDeleteService(
  input: SuppliersDeleteServiceInput,
): Promise<{ success: boolean; data: { id: string; is_active: boolean } }> {
  const { id, actorId, ipAddress } = input;

  await db.transaction(async (tx) => {
    // 1. Verify existence
    const current = await findSupplierById(id, tx);
    if (!current || !current.isActive) {
      throw new NotFoundError("Pemasok tidak ditemukan");
    }

    // 2. Perform soft delete
    await deleteSupplier(id, tx);

    // 3. Write audit log
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "supplier",
      entityId: id,
      action: "delete",
      beforeState: {
        id: current.id,
        code: current.code,
        name: current.name,
        inisial: current.inisial,
        category: current.category,
        is_active: current.isActive,
      },
      afterState: null,
      ipAddress,
    });
  });

  await invalidateCacheNamespace("mdcache:suppliers:*");

  return {
    success: true,
    data: {
      id,
      is_active: false,
    },
  };
}
