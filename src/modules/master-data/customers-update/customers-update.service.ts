import { db } from "@/db/client";
import {
  findCategoryByTypeAndNameOrId,
  findCustomerByCode,
  findCustomerById,
  findCustomerByName,
  getNextCustomerCode,
  updateCustomer,
  findCustomerByInisial,
} from "../master-data.repository";
import { NotFoundError, ConflictError, ValidationError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCascadeCache } from "@/lib/cache";
import { isUniqueConstraintViolation, validateGapFillingCode } from "../master-data-code.helper";
import type { customersUpdateRequest } from "./customers-update.schema";
import type { Customer } from "../master-data.schema";

export type CustomersUpdateServiceInput = {
  id: string;
  payload: customersUpdateRequest;
  actorId: string;
  ipAddress: string | null;
};

export async function customersUpdateService(
  input: CustomersUpdateServiceInput,
): Promise<Customer> {
  const { id, payload, actorId, ipAddress } = input;

  const result = await db.transaction(async (tx) => {
    // 1. Load customer
    const current = await findCustomerById(id, tx);
    if (!current) {
      throw new NotFoundError("Pelanggan tidak ditemukan");
    }

    // 2. Compute granular diff
    const beforeState: Record<string, unknown> = { id };
    const afterState: Record<string, unknown> = { id };
    const updatePatch: {
      code?: string;
      name?: string;
      inisial?: string;
      categoryId?: string;
    } = {};

    const upperName = payload.name?.toUpperCase();
    let hasChanges = false;

    // Check code (gap-filling manual code)
    if (payload.code !== undefined) {
      const upperCode = payload.code.toUpperCase();
      if (upperCode !== current.code.toUpperCase()) {
        await validateGapFillingCode({
          inputCode: upperCode,
          prefix: "CUST",
          getNextCode: () => getNextCustomerCode(tx),
        });
        const existingCode = await findCustomerByCode(upperCode, tx);
        if (existingCode && existingCode.id !== id) {
          throw new ConflictError("DUPLICATE_CUSTOMER_CODE", "Kode Pelanggan sudah digunakan");
        }
        beforeState.code = current.code;
        afterState.code = upperCode;
        updatePatch.code = upperCode;
        hasChanges = true;
      }
    }

    // Check name
    if (upperName !== undefined && upperName !== current.name) {
      const existing = await findCustomerByName(upperName, tx);
      if (existing && existing.id !== id) {
        throw new ConflictError("DUPLICATE_CUSTOMER_NAME", "Pelanggan sudah pernah ditambahkan");
      }
      beforeState.name = current.name;
      afterState.name = upperName;
      updatePatch.name = upperName;
      hasChanges = true;
    }

    // Check inisial
    if (payload.inisial !== undefined) {
      const upperInisial = payload.inisial.toUpperCase();
      if (upperInisial !== current.inisial) {
        const existingInitial = await findCustomerByInisial(upperInisial, tx);
        if (existingInitial && existingInitial.id !== id) {
          throw new ConflictError(
            "DUPLICATE_CUSTOMER_INITIAL",
            "Inisial Pelanggan sudah pernah ditambahkan",
          );
        }
        beforeState.inisial = current.inisial;
        afterState.inisial = upperInisial;
        updatePatch.inisial = upperInisial;
        hasChanges = true;
      }
    }

    let updatedCategoryName: string | undefined;

    // Check category (resolve name or id)
    if (payload.category !== undefined) {
      const category = await findCategoryByTypeAndNameOrId("customer", payload.category, tx);
      if (!category || !category.id) {
        throw new ValidationError(`Kategori Pelanggan "${payload.category}" tidak ditemukan`);
      }
      if (category.name !== current.category && category.id !== current.categoryId) {
        beforeState.category = current.category;
        afterState.category = category.name;
        updatePatch.categoryId = category.id;
        updatedCategoryName = category.name;
        hasChanges = true;
      }
    }

    // 3. Return current customer directly if no changes (no-op)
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

    // 4. Update row inside transaction (with TOCTOU unique constraint fallback)
    let updated: Awaited<ReturnType<typeof updateCustomer>>;
    try {
      updated = await updateCustomer(id, updatePatch, tx);
    } catch (err) {
      if (isUniqueConstraintViolation(err, "ux_customers_code")) {
        throw new ConflictError("DUPLICATE_CUSTOMER_CODE", "Kode Pelanggan sudah digunakan");
      }
      throw err;
    }

    // 5. Write to audit logs
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "customer",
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
      category: updatedCategoryName ?? current.category,
      is_active: updated.isActive,
      created_at: (updated.createdAt ?? new Date()).toISOString(),
      updated_at: (updated.updatedAt ?? new Date()).toISOString(),
    };
  });

  await invalidateCascadeCache("customers");

  return result;
}
