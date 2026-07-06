import { db } from "@/db/client";
import {
  findCategoryByTypeAndNameOrId,
  findCustomerById,
  findCustomerByName,
  updateCustomer,
  findCustomerByInisial,
} from "../master-data.repository";
import { NotFoundError, ConflictError, ValidationError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";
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

    // 3. Compute granular diff
    const beforeState: Record<string, unknown> = { id };
    const afterState: Record<string, unknown> = { id };
    const updatePatch: Record<string, unknown> = {};

    const upperName = payload.name?.toUpperCase();
    let hasChanges = false;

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
      if (!category) {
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

    // 4. Return current customer directly if no changes (no-op)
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

    // 5. Update row inside transaction
    const updated = await updateCustomer(id, updatePatch, tx);

    // 6. Write to audit logs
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

  await invalidateCacheNamespace("mdcache:customers:*");

  return result;
}
