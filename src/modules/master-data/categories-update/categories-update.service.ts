import { db } from "@/db/client";
import {
  findCategoryById,
  findCategoryByTypeAndName,
  updateCategory,
} from "../master-data.repository";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";
import type { CategoriesUpdateRequest } from "./categories-update.schema";
import type { Category } from "../master-data.schema";

export type CategoriesUpdateServiceInput = {
  id: string;
  payload: CategoriesUpdateRequest;
  actorId: string;
  ipAddress: string | null;
};

export async function categoriesUpdateService(
  input: CategoriesUpdateServiceInput,
): Promise<Category> {
  const { id, payload, actorId, ipAddress } = input;

  const result = await db.transaction(async (tx) => {
    // 1. Verify existence
    const current = await findCategoryById(id, tx);
    if (!current) {
      throw new NotFoundError("Kategori tidak ditemukan");
    }

    const nextType = payload.type ?? current.type;
    const nextName = (payload.name ?? current.name).toUpperCase();

    // 2. If name or type changes, check uniqueness
    if (payload.name !== undefined || payload.type !== undefined) {
      const existing = await findCategoryByTypeAndName(nextType, nextName, tx);
      if (existing && existing.id !== id) {
        throw new ConflictError("DUPLICATE_CATEGORY_NAME", "Kategori sudah tersedia");
      }
    }

    const patch: { type?: string; name?: string } = {};
    if (payload.type !== undefined) patch.type = payload.type;
    if (payload.name !== undefined) patch.name = payload.name.toUpperCase();

    // 3. Perform update
    const updated = await updateCategory(id, patch, tx);

    // 4. Log audit
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "category",
      entityId: id,
      action: "update",
      beforeState: {
        id: current.id,
        type: current.type,
        name: current.name,
        is_active: current.isActive,
      },
      afterState: {
        id: updated.id,
        type: updated.type,
        name: updated.name,
        is_active: updated.isActive,
      },
      ipAddress,
    });

    return {
      id: updated.id ?? "",
      type: updated.type as "supplier" | "customer" | "material" | "vehicle" | "unit",
      name: updated.name,
      is_active: updated.isActive,
    };
  });

  await invalidateCacheNamespace("mdcache:categories:*");

  return result;
}
