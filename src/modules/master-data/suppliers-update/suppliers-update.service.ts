import { db } from "@/db/client";
import {
  findSupplierByCode,
  findSupplierById,
  findSupplierByName,
  findSupplierByInisial,
  findCategoryByTypeAndNameOrId,
  getNextSupplierCode,
  updateSupplier,
} from "../master-data.repository";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCascadeCache } from "@/lib/cache";
import { isUniqueConstraintViolation, validateGapFillingCode } from "../master-data-code.helper";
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

    const beforeState: Record<string, unknown> = { id: current.id };
    const afterState: Record<string, unknown> = { id: current.id };
    const patch: {
      code?: string;
      name?: string;
      inisial?: string;
      categoryId?: string;
    } = {};
    let hasChanges = false;

    if (payload.code !== undefined) {
      const upperCode = payload.code.toUpperCase();
      if (upperCode !== current.code.toUpperCase()) {
        await validateGapFillingCode({
          inputCode: upperCode,
          prefix: "SUPP",
          getNextCode: () => getNextSupplierCode(tx),
        });
        const existingCode = await findSupplierByCode(upperCode, tx);
        if (existingCode && existingCode.id !== id) {
          throw new ConflictError("DUPLICATE_SUPPLIER_CODE", "Kode Pemasok sudah digunakan");
        }
        beforeState.code = current.code;
        afterState.code = upperCode;
        patch.code = upperCode;
        hasChanges = true;
      }
    }

    if (payload.name !== undefined) {
      const upperName = payload.name.toUpperCase();
      if (upperName !== current.name) {
        const existing = await findSupplierByName(upperName, tx);
        if (existing && existing.id !== id) {
          throw new ConflictError("DUPLICATE_SUPPLIER_NAME", "Nama Pemasok sudah digunakan");
        }
        beforeState.name = current.name;
        afterState.name = upperName;
        patch.name = upperName;
        hasChanges = true;
      }
    }

    if (payload.inisial !== undefined) {
      const upperInisial = payload.inisial.toUpperCase();
      if (upperInisial !== current.inisial) {
        const existing = await findSupplierByInisial(upperInisial, tx);
        if (existing && existing.id !== id) {
          throw new ConflictError("DUPLICATE_SUPPLIER_INITIAL", "Inisial Pemasok sudah tersimpan");
        }
        beforeState.inisial = current.inisial;
        afterState.inisial = upperInisial;
        patch.inisial = upperInisial;
        hasChanges = true;
      }
    }

    let categoryName = current.category;
    if (payload.category !== undefined) {
      const category = await findCategoryByTypeAndNameOrId("supplier", payload.category, tx);
      if (!category || !category.id) {
        throw new ValidationError(`Kategori Pemasok "${payload.category}" tidak ditemukan`);
      }
      if (category.name !== current.category && category.id !== current.categoryId) {
        beforeState.category = current.category;
        afterState.category = category.name;
        patch.categoryId = category.id;
        categoryName = category.name;
        hasChanges = true;
      }
    }

    if (!hasChanges) {
      return {
        id: current.id ?? "",
        code: current.code,
        name: current.name,
        inisial: current.inisial,
        category: current.category,
        is_active: current.isActive,
        created_at: (current.createdAt ?? new Date()).toISOString(),
        updated_at: (current.updatedAt ?? new Date()).toISOString(),
      };
    }

    // 2. Perform update inside transaction (with TOCTOU unique constraint fallback)
    let updated: Awaited<ReturnType<typeof updateSupplier>>;
    try {
      updated = await updateSupplier(id, patch, tx);
    } catch (err) {
      if (isUniqueConstraintViolation(err, "ux_suppliers_code")) {
        throw new ConflictError("DUPLICATE_SUPPLIER_CODE", "Kode Pemasok sudah digunakan");
      }
      throw err;
    }

    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "supplier",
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
      inisial: updated.inisial,
      category: categoryName,
      is_active: updated.isActive,
      created_at: (updated.createdAt ?? new Date()).toISOString(),
      updated_at: (updated.updatedAt ?? new Date()).toISOString(),
    };
  });

  await invalidateCascadeCache("suppliers");

  return result;
}
