import { db } from "@/db/client";
import {
  findCategoryByTypeAndNameOrId,
  findMaterialById,
  findMaterialByCode,
  updateMaterial,
  findMaterialByName,
} from "../master-data.repository";
import { NotFoundError, ConflictError, ValidationError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";
import type { materialsUpdateRequest } from "./materials-update.schema";
import type { Material } from "../master-data.schema";

export type MaterialsUpdateServiceInput = {
  id: string;
  payload: materialsUpdateRequest;
  actorId: string;
  ipAddress: string | null;
};

export async function materialsUpdateService(
  input: MaterialsUpdateServiceInput,
): Promise<Material> {
  const { id, payload, actorId, ipAddress } = input;

  const result = await db.transaction(async (tx) => {
    // 1. Load current material
    const current = await findMaterialById(id, tx);
    if (!current) {
      throw new NotFoundError("Barang dan Jasa tidak ditemukan");
    }

    // 2. Format code and check uniqueness if changed
    let upperCode: string | undefined;
    if (payload.code !== undefined) {
      upperCode = payload.code.toUpperCase();
      if (upperCode !== current.code) {
        const existing = await findMaterialByCode(upperCode, tx);
        if (existing && existing.id !== id) {
          throw new ConflictError(
            "DUPLICATE_MATERIAL_CODE",
            "Kode Barang dan Jasa sudah terdaftar",
          );
        }
      }
    }

    // 3. Compute granular diff
    const beforeState: Record<string, unknown> = { id };
    const afterState: Record<string, unknown> = { id };
    const updatePatch: Record<string, unknown> = {};

    let hasChanges = false;

    // Check code
    if (upperCode !== undefined && upperCode !== current.code) {
      beforeState.code = current.code;
      afterState.code = upperCode;
      updatePatch.code = upperCode;
      hasChanges = true;
    }

    // Check name
    if (payload.name !== undefined) {
      const upperName = payload.name.toUpperCase();
      if (upperName !== current.name) {
        const existingName = await findMaterialByName(upperName, tx);
        if (existingName && existingName.id !== id) {
          throw new ConflictError(
            "DUPLICATE_MATERIAL_NAME",
            "Nama Barang dan Jasa sudah tersimpan",
          );
        }
        beforeState.name = current.name;
        afterState.name = upperName;
        updatePatch.name = upperName;
        hasChanges = true;
      }
    }

    let resolvedCategoryName: string | undefined;

    // Check category (resolve name or id)
    if (payload.category !== undefined) {
      const category = await findCategoryByTypeAndNameOrId("material", payload.category, tx);
      if (!category) {
        throw new ValidationError(`Kategori "${payload.category}" tidak ditemukan`);
      }
      if (category.name !== current.category && category.id !== current.categoryId) {
        beforeState.category = current.category;
        afterState.category = category.name;
        updatePatch.categoryId = category.id;
        resolvedCategoryName = category.name;
        hasChanges = true;
      }
    }

    // Check default unit
    if (payload.default_unit !== undefined && payload.default_unit !== current.defaultUnit) {
      beforeState.default_unit = current.defaultUnit;
      afterState.default_unit = payload.default_unit;
      updatePatch.defaultUnit = payload.default_unit;
      hasChanges = true;
    }

    // 4. Return current material directly if no changes (no-op)
    if (!hasChanges) {
      return {
        id: current.id ?? "",
        code: current.code,
        name: current.name,
        category: current.category,
        default_unit: current.defaultUnit as "ton" | "m3" | "RIT",
        is_active: current.isActive,
        created_at: (current.createdAt ?? new Date()).toISOString(),
        updated_at: (current.updatedAt ?? new Date()).toISOString(),
      };
    }

    // 5. Update row inside transaction
    const updated = await updateMaterial(id, updatePatch, tx);

    // 6. Write to audit logs
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "material",
      entityId: id,
      action: "update",
      beforeState,
      afterState,
      ipAddress,
    });

    return {
      id: updated.id ?? "",
      code: updated.code,
      name: updated.name,
      category: resolvedCategoryName ?? current.category,
      default_unit: updated.defaultUnit as "ton" | "m3" | "RIT",
      is_active: updated.isActive,
      created_at: (updated.createdAt ?? new Date()).toISOString(),
      updated_at: (updated.updatedAt ?? new Date()).toISOString(),
    };
  });

  await invalidateCacheNamespace("mdcache:materials:*");

  return result;
}
