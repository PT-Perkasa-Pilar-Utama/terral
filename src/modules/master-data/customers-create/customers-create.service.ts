import { db } from "@/db/client";
import {
  findCategoryByTypeAndNameOrId,
  findCustomerByCode,
  findCustomerByName,
  getNextCustomerCode,
  insertCustomer,
  findCustomerByInisial,
} from "../master-data.repository";
import { ConflictError, ValidationError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCascadeCache } from "@/lib/cache";
import { isUniqueConstraintViolation, validateGapFillingCode } from "../master-data-code.helper";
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

    // 3. Resolve code: validate manual gap-filling code or auto-generate next CUSTXXXX
    let targetCode: string;
    if (payload.code !== undefined) {
      targetCode = await validateGapFillingCode({
        inputCode: payload.code,
        prefix: "CUST",
        getNextCode: () => getNextCustomerCode(tx),
      });
      const existingCode = await findCustomerByCode(targetCode, tx);
      if (existingCode) {
        throw new ConflictError("DUPLICATE_CUSTOMER_CODE", "Kode Pelanggan sudah digunakan");
      }
    } else {
      targetCode = await getNextCustomerCode(tx);
    }

    // 4. Insert customer inside transaction (with TOCTOU unique constraint fallback)
    let newCustomer: Awaited<ReturnType<typeof insertCustomer>>;
    try {
      newCustomer = await insertCustomer(
        {
          code: targetCode,
          name: upperName,
          inisial: upperInisial,
          categoryId: category.id,
        },
        tx,
      );
    } catch (err) {
      if (isUniqueConstraintViolation(err, "ux_customers_code")) {
        throw new ConflictError("DUPLICATE_CUSTOMER_CODE", "Kode Pelanggan sudah digunakan");
      }
      throw err;
    }

    const customerId = newCustomer.id ?? "";

    // 5. Write to audit logs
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

  await invalidateCascadeCache("customers");

  return result;
}
