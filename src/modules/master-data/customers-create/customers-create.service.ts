import { db } from "@/db/client";
import {
  findCategoryByTypeAndNameOrId,
  findCustomerByName,
  getNextCustomerCode,
  insertCustomer,
  findCustomerByInisial,
} from "../master-data.repository";
import { ConflictError, ValidationError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";
import type { customersCreateRequest } from "./customers-create.schema";
import type { Customer } from "../master-data.schema";

export type CustomersCreateServiceInput = {
  payload: customersCreateRequest;
  actorId: string;
  ipAddress: string | null;
};

export async function customersCreateService(
  input: CustomersCreateServiceInput,
): Promise<Customer> {
  const { payload, actorId, ipAddress } = input;

  const result = await db.transaction(async (tx) => {
    const upperName = payload.name.toUpperCase();
    const upperInisial = payload.inisial.toUpperCase();

    // 1. Enforce unique customer name (case-insensitive)
    const existing = await findCustomerByName(upperName, tx);
    if (existing) {
      throw new ConflictError("DUPLICATE_CUSTOMER_NAME", "Pelanggan sudah pernah ditambahkan");
    }

    // Enforce unique customer initial (case-insensitive)
    const existingInitial = await findCustomerByInisial(upperInisial, tx);
    if (existingInitial) {
      throw new ConflictError(
        "DUPLICATE_CUSTOMER_INITIAL",
        "Inisial Pelanggan sudah pernah ditambahkan",
      );
    }

    // 2. Resolve category name to its id (FK)
    const category = await findCategoryByTypeAndNameOrId("customer", payload.category, tx);
    if (!category || !category.id) {
      throw new ValidationError(`Kategori Pelanggan "${payload.category}" tidak ditemukan`);
    }

    // 3. Generate next customer code CUSTXXXX
    const nextCode = await getNextCustomerCode(tx);

    // 4. Insert customer inside transaction
    const newCustomer = await insertCustomer(
      {
        code: nextCode,
        name: upperName,
        inisial: upperInisial,
        categoryId: category.id,
      },
      tx,
    );

    const customerId = newCustomer.id ?? "";

    // 4. Write to audit logs
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "customer",
      entityId: customerId,
      action: "create",
      beforeState: null,
      afterState: {
        id: customerId,
        code: newCustomer.code,
        name: newCustomer.name,
        inisial: newCustomer.inisial,
        category: category.name,
        is_active: newCustomer.isActive,
      },
      ipAddress,
    });

    return {
      id: customerId,
      code: newCustomer.code,
      name: newCustomer.name,
      inisial: newCustomer.inisial,
      category: category.name,
      is_active: newCustomer.isActive,
      created_at: (newCustomer.createdAt ?? new Date()).toISOString(),
      updated_at: (newCustomer.updatedAt ?? new Date()).toISOString(),
    };
  });

  await invalidateCacheNamespace("mdcache:customers:*");

  return result;
}
