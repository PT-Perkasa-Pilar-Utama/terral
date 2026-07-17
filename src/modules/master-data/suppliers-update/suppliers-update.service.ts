import { db } from "@/db/client";
import {
  findSupplierById,
  findSupplierByName,
  findSupplierByInisial,
  findCategoryByTypeAndNameOrId,
  updateSupplier,
} from "../master-data.repository";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";
import type { SuppliersUpdateRequest } from "./suppliers-update.schema";
import type { Supplier } from "../master-data.schema";

export type SuppliersUpdateServiceInput = {
  id: string;
  payload: SuppliersUpdateRequest;
  actorId: string;
  ipAddress: string | null;
};

export async function suppliersUpdateService(
  input: SuppliersUpdateServiceInput,
): Promise<Supplier> {
  const { id, payload, actorId, ipAddress } = input;

  const result = await db.transaction(async (tx) => {
    // 1. Verify existence
    const current = await findSupplierById(id, tx);
    if (!current) {
      throw new NotFoundError("Pemasok tidak ditemukan");
    }

    const patch: {
      name?: string;
      inisial?: string;
      categoryId?: string;
    } = {};

    if (payload.name !== undefined) {
      const upperName = payload.name.toUpperCase();
      const existing = await findSupplierByName(upperName, tx);
      if (existing && existing.id !== id) {
        throw new ConflictError("DUPLICATE_SUPPLIER_NAME", "Nama Pemasok sudah digunakan");
      }
      patch.name = upperName;
    }

    if (payload.inisial !== undefined) {
      const upperInisial = payload.inisial.toUpperCase();
      const existing = await findSupplierByInisial(upperInisial, tx);
      if (existing && existing.id !== id) {
        throw new ConflictError("DUPLICATE_SUPPLIER_INITIAL", "Inisial Pemasok sudah tersimpan");
      }
      patch.inisial = upperInisial;
    }

    let categoryName = current.category;
    if (payload.category !== undefined) {
      const category = await findCategoryByTypeAndNameOrId("supplier", payload.category, tx);
      if (!category || !category.id) {
        throw new ValidationError(`Kategori Pemasok "${payload.category}" tidak ditemukan`);
      }
      patch.categoryId = category.id;
      categoryName = category.name;
    }

    // 2. Perform update
    const updated = await updateSupplier(id, patch, tx);

    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "supplier",
      entityId: id,
      action: "update",
      beforeState: {
        id: current.id,
        code: current.code,
        name: current.name,
        inisial: current.inisial,
        category: current.category,
        is_active: current.isActive,
      },
      afterState: {
        id: updated.id,
        code: updated.code,
        name: updated.name,
        inisial: updated.inisial,
        category: categoryName,
        is_active: updated.isActive,
      },
      ipAddress,
    });

    return {
      id: updated.id ?? "",
      code: updated.code,
      name: updated.name,
      inisial: updated.inisial,
      category: categoryName,
      is_active: updated.isActive,
      created_at: (updated.createdAt ?? new Date()).toISOString(),
      updated_at: (updated.updatedAt ?? new Date()).toISOString(),
    };
  });

  await invalidateCacheNamespace("mdcache:suppliers:*");

  return result;
}
