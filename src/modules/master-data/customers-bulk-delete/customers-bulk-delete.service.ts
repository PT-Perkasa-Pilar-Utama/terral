import { db } from "@/db/client";
import { findCustomerById, deleteCustomer } from "../master-data.repository";
import { NotFoundError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCascadeCache } from "@/lib/cache";

export type CustomersBulkDeleteServiceInput = {
  ids: string[];
  actorId: string;
  ipAddress: string | null;
};

export type CustomersBulkDeleteServiceResult = {
  count: number;
  ids: string[];
};

export async function customersBulkDeleteService(
  input: CustomersBulkDeleteServiceInput,
): Promise<CustomersBulkDeleteServiceResult> {
  const { ids, actorId, ipAddress } = input;
  const uniqueIds = Array.from(new Set(ids));

  if (uniqueIds.length === 0) {
    return { count: 0, ids: [] };
  }

  await db.transaction(async (tx) => {
    for (const id of uniqueIds) {
      // 1. Verify existence and active status
      const customer = await findCustomerById(id, tx);
      if (!customer || !customer.isActive) {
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
    }
  });

  try {
    await invalidateCascadeCache("customers");
  } catch {
    // Fail-silent
  }

  return {
    count: uniqueIds.length,
    ids: uniqueIds,
  };
}
