import { db } from "@/db/client";
import { findCategoryById, deleteCategory } from "../master-data.repository";
import { NotFoundError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCascadeCache } from "@/lib/cache";

export type CategoriesBulkDeleteServiceInput = {
  ids: string[];
  actorId: string;
  ipAddress: string | null;
};

export type CategoriesBulkDeleteServiceResult = {
  count: number;
  ids: string[];
};

export async function categoriesBulkDeleteService(
  input: CategoriesBulkDeleteServiceInput,
): Promise<CategoriesBulkDeleteServiceResult> {
  const { ids, actorId, ipAddress } = input;
  const uniqueIds = Array.from(new Set(ids));

  if (uniqueIds.length === 0) {
    return { count: 0, ids: [] };
  }

  await db.transaction(async (tx) => {
    for (const id of uniqueIds) {
      // 1. Verify existence and active status
      const category = await findCategoryById(id, tx);
      if (!category || !category.isActive) {
        throw new NotFoundError("Kategori tidak ditemukan");
      }

      // 2. Perform soft delete
      const deleted = await deleteCategory(id, tx);

      // 3. Write audit log
      await auditService.log(tx, {
        userId: actorId,
        module: "master_data",
        entityType: "category",
        entityId: id,
        action: "delete",
        beforeState: {
          id: category.id,
          type: category.type,
          name: category.name,
          is_active: category.isActive,
        },
        afterState: {
          id: deleted.id,
          type: deleted.type,
          name: deleted.name,
          is_active: deleted.isActive,
        },
        ipAddress,
      });
    }
  });

  try {
    await invalidateCascadeCache("categories");
  } catch {
    // Fail-silent
  }

  return {
    count: uniqueIds.length,
    ids: uniqueIds,
  };
}
