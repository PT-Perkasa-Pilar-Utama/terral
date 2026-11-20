import { db } from "@/db/client";
import { findSupplierById, deleteSupplier } from "../master-data.repository";
import { NotFoundError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCascadeCache } from "@/lib/cache";

export type SuppliersBulkDeleteServiceInput = {
  ids: string[];
  actorId: string;
  ipAddress: string | null;
};

export type SuppliersBulkDeleteServiceResult = {
  count: number;
  ids: string[];
};

export async function suppliersBulkDeleteService(
  input: SuppliersBulkDeleteServiceInput,
): Promise<SuppliersBulkDeleteServiceResult> {
  const { ids, actorId, ipAddress } = input;
  const uniqueIds = Array.from(new Set(ids));

  if (uniqueIds.length === 0) {
    return { count: 0, ids: [] };
  }

  await db.transaction(async (tx) => {
    for (const id of uniqueIds) {
      // 1. Verify existence and active status
      const supplier = await findSupplierById(id, tx);
      if (!supplier || !supplier.isActive) {
        throw new NotFoundError("Supplier tidak ditemukan");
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
          id: supplier.id,
          code: supplier.code,
          name: supplier.name,
          inisial: supplier.inisial,
          category: supplier.category,
          is_active: supplier.isActive,
        },
        afterState: null,
        ipAddress,
      });
    }
  });

  try {
    await invalidateCascadeCache("suppliers");
  } catch {
    // Fail-silent
  }

  return {
    count: uniqueIds.length,
    ids: uniqueIds,
  };
}
