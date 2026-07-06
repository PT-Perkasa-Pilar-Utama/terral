import { db } from "@/db/client";
import { findCustomerById, deleteCustomer } from "../master-data.repository";
import { NotFoundError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";

import { invalidateCacheNamespace } from "@/lib/cache";

export type CustomersDeleteServiceInput = {
  id: string;
  actorId: string;
  ipAddress: string | null;
};

export async function customersDeleteService(
  input: CustomersDeleteServiceInput,
): Promise<{ id: string; is_active: false }> {
  const { id, actorId, ipAddress } = input;

  const result = await db.transaction(async (tx): Promise<{ id: string; is_active: false }> => {
    // 1. Fetch customer to verify existence
    const customer = await findCustomerById(id, tx);
    if (!customer) {
      throw new NotFoundError("Pelanggan tidak ditemukan");
    }

    // 2. Perform soft delete
    const deleted = await deleteCustomer(id, tx);

    // 3. Write audit log
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "customer",
      entityId: id,
      action: "delete",
      beforeState: {
        id,
        is_active: customer.isActive,
        code: customer.code,
      },
      afterState: {
        code: deleted.code,
      },
      ipAddress,
    });

    return {
      id,
      is_active: false,
    };
  });

  await invalidateCacheNamespace("mdcache:customers:*");

  return result;
}
