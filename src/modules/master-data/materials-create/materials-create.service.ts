import { db } from "@/db/client";
import {
  findCategoryByTypeAndNameOrId,
  findMaterialByCode,
  insertMaterial,
  findMaterialByName,
} from "../master-data.repository";
import { ConflictError, ValidationError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";
import type { materialsCreateRequest } from "./materials-create.schema";
import type { Material } from "../master-data.schema";

export type MaterialsCreateServiceInput = {
  payload: materialsCreateRequest;
  actorId: string;
  ipAddress: string | null;
};

export async function materialsCreateService(
  input: MaterialsCreateServiceInput,
): Promise<Material> {
  const { payload, actorId, ipAddress } = input;

  const result = await db.transaction(async (tx) => {
    const upperCode = payload.code.toUpperCase();

    // 1. Enforce unique material code (case-insensitive)
    const existing = await findMaterialByCode(upperCode, tx);
    if (existing) {
      throw new ConflictError("DUPLICATE_MATERIAL_CODE", "Kode Barang dan Jasa sudah terdaftar");
    }

    // 2. Resolve category name to its id (FK)
    const category = await findCategoryByTypeAndNameOrId("material", payload.category, tx);
    if (!category || !category.id) {
      throw new ValidationError(`Kategori "${payload.category}" tidak ditemukan`);
    }

    const upperName = payload.name.toUpperCase();

    // Enforce unique material name (case-insensitive)
    const existingName = await findMaterialByName(upperName, tx);
    if (existingName) {
      throw new ConflictError("DUPLICATE_MATERIAL_NAME", "Nama Barang dan Jasa sudah tersimpan");
    }

    // 3. Insert material inside transaction
    const newMaterial = await insertMaterial(
      {
        code: upperCode,
        name: upperName,
        categoryId: category.id,
        defaultUnit: payload.default_unit,
      },
      tx,
    );

    const materialId = newMaterial.id ?? "";

    // 3. Write to audit logs
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "material",
      entityId: materialId,
      action: "create",
      beforeState: null,
      afterState: {
        id: materialId,
        code: newMaterial.code,
        name: newMaterial.name,
        category: category.name,
        default_unit: newMaterial.defaultUnit,
        is_active: newMaterial.isActive,
      },
      ipAddress,
    });

    return {
      id: materialId,
      code: newMaterial.code,
      name: newMaterial.name,
      category: category.name,
      default_unit: newMaterial.defaultUnit as "ton" | "m3" | "RIT",
      is_active: newMaterial.isActive,
      created_at: (newMaterial.createdAt ?? new Date()).toISOString(),
      updated_at: (newMaterial.updatedAt ?? new Date()).toISOString(),
    };
  });

  await invalidateCacheNamespace("mdcache:materials:*");

  return result;
}
