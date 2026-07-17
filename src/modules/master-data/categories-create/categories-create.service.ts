import { db } from "@/db/client";
import { findCategoryByTypeAndName, insertCategory } from "../master-data.repository";
import { ConflictError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";
import type { CategoriesCreateRequest } from "./categories-create.schema";
import type { Category } from "../master-data.schema";

export type CategoriesCreateServiceInput = {
  payload: CategoriesCreateRequest;
  actorId: string;
  ipAddress: string | null;
};

export async function categoriesCreateService(
  input: CategoriesCreateServiceInput,
): Promise<Category> {
  const { payload, actorId, ipAddress } = input;

  const result = await db.transaction(async (tx) => {
    const type = payload.type;
    const name = payload.name.toUpperCase();

    // 1. Enforce unique name per type (case-insensitive done via ilike inside queries)
    const existing = await findCategoryByTypeAndName(type, name, tx);
    if (existing) {
      throw new ConflictError("DUPLICATE_CATEGORY_NAME", "Kategori sudah tersedia");
    }

    // 2. Insert category
    const newCategory = await insertCategory({ type, name }, tx);
    const categoryId = newCategory.id ?? "";

    // 3. Write to audit logs
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "category",
      entityId: categoryId,
      action: "create",
      beforeState: null,
      afterState: {
        id: categoryId,
        type: newCategory.type,
        name: newCategory.name,
        is_active: newCategory.isActive,
      },
      ipAddress,
    });

    return {
      id: categoryId,
      type: newCategory.type as "supplier" | "customer" | "material" | "vehicle" | "unit",
      name: newCategory.name,
      is_active: newCategory.isActive,
    };
  });

  await invalidateCacheNamespace("mdcache:categories:*");

  return result;
}
