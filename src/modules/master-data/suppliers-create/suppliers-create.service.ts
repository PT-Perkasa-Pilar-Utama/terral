import { db } from "@/db/client";
import {
  findCategoryByTypeAndNameOrId,
  findSupplierByCode,
  findSupplierByName,
  findSupplierByInisial,
  getNextSupplierCode,
  insertSupplier,
} from "../master-data.repository";
import { ConflictError, ValidationError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCascadeCache } from "@/lib/cache";
import { isUniqueConstraintViolation, validateGapFillingCode } from "../master-data-code.helper";
import type { SuppliersCreateRequest } from "./suppliers-create.schema";
import type { Supplier } from "../master-data.schema";

export type SuppliersCreateServiceInput = {
  payload: SuppliersCreateRequest;
  actorId: string;
  ipAddress: string | null;
};

export async function suppliersCreateService(
  input: SuppliersCreateServiceInput,
): Promise<Supplier> {
  const { payload, actorId, ipAddress } = input;

  const result = await db.transaction(async (tx) => {
    const upperName = payload.name.toUpperCase();
    const upperInisial = payload.inisial.toUpperCase();

    // 1. Enforce unique supplier name (case-insensitive)
    const existing = await findSupplierByName(upperName, tx);
    if (existing) {
      throw new ConflictError("DUPLICATE_SUPPLIER_NAME", "Pemasok sudah pernah ditambahkan");
    }

    const existingByInisial = await findSupplierByInisial(upperInisial, tx);
    if (existingByInisial) {
      throw new ConflictError("DUPLICATE_SUPPLIER_INITIAL", "Inisial Pemasok sudah tersimpan");
    }

    // 2. Resolve category name to its id (FK)
    const category = await findCategoryByTypeAndNameOrId("supplier", payload.category, tx);
    if (!category || !category.id) {
      throw new ValidationError(`Kategori Pemasok "${payload.category}" tidak ditemukan`);
    }

    // 3. Resolve code: validate manual gap-filling code or auto-generate next SUPPXXXX
    let targetCode: string;
    if (payload.code !== undefined) {
      targetCode = await validateGapFillingCode({
        inputCode: payload.code,
        prefix: "SUPP",
        getNextCode: () => getNextSupplierCode(tx),
      });
      const existingCode = await findSupplierByCode(targetCode, tx);
      if (existingCode) {
        throw new ConflictError("DUPLICATE_SUPPLIER_CODE", "Kode Pemasok sudah digunakan");
      }
    } else {
      targetCode = await getNextSupplierCode(tx);
    }

    // 4. Insert supplier inside transaction (with TOCTOU unique constraint fallback)
    let newSupplier: Awaited<ReturnType<typeof insertSupplier>>;
    try {
      newSupplier = await insertSupplier(
        {
          code: targetCode,
          name: upperName,
          inisial: upperInisial,
          categoryId: category.id,
        },
        tx,
      );
    } catch (err) {
      if (isUniqueConstraintViolation(err, "ux_suppliers_code")) {
        throw new ConflictError("DUPLICATE_SUPPLIER_CODE", "Kode Pemasok sudah digunakan");
      }
      throw err;
    }

    const supplierId = newSupplier.id ?? "";

    // 5. Write to audit logs
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "supplier",
      entityId: supplierId,
      action: "create",
      beforeState: null,
      afterState: {
        id: supplierId,
        code: newSupplier.code,
        name: newSupplier.name,
        inisial: newSupplier.inisial,
        category: category.name,
        is_active: newSupplier.isActive,
      },
      ipAddress,
    });

    return {
      id: supplierId,
      code: newSupplier.code,
      name: newSupplier.name,
      inisial: newSupplier.inisial,
      category: category.name,
      is_active: newSupplier.isActive,
      created_at: (newSupplier.createdAt ?? new Date()).toISOString(),
      updated_at: (newSupplier.updatedAt ?? new Date()).toISOString(),
    };
  });

  await invalidateCascadeCache("suppliers");

  return result;
}
