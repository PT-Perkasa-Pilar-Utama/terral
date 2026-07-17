import { db } from "@/db/client";
import { findCategoryById, deleteCategory } from "../master-data.repository";
import { NotFoundError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";

export type CategoriesDeleteServiceInput = {
  id: string;
  actorId: string;
  ipAddress: string | null;
};

export async function categoriesDeleteService(
  input: CategoriesDeleteServiceInput,
): Promise<{ success: boolean; data: { id: string; is_active: boolean } }> {
  const { id, actorId, ipAddress } = input;

  const result = await db.transaction(async (tx) => {
    // 1. Verify existence
    const current = await findCategoryById(id, tx);
    if (!current || !current.isActive) {
      throw new NotFoundError("Kategori tidak ditemukan");
    }

    // 2. Perform soft delete
    const deleted = await deleteCategory(id, tx);

    // 3. Log audit
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "category",
      entityId: id,
      action: "delete",
      beforeState: {
        id: current.id,
        type: current.type,
        name: current.name,
        is_active: current.isActive,
      },
      afterState: {
        id: deleted.id,
        type: deleted.type,
        name: deleted.name,
        is_active: deleted.isActive,
      },
      ipAddress,
    });

    return {
      success: true,
      data: {
        id: deleted.id ?? "",
        is_active: deleted.isActive,
      },
    };
  });

  await invalidateCacheNamespace("mdcache:categories:*");

  return result;
}
