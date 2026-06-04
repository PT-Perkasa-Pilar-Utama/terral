import { db } from "@/db/client";
import { NotFoundError, InvalidTransitionError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import {
  findWorkOrderStatusById,
  updateWorkOrderStatusToSubmitted,
} from "../work-orders.repository";

export type SubmitWorkOrderServiceInput = {
  workOrderId: string;
  actorId: string;
  ipAddress: string | null;
};

export type SubmitWorkOrderServiceOutput = {
  id: string;
  status: "ready_to_process";
  submitted_at: string;
};

/**
 * Service to transition a work order from ongoing to ready_to_process.
 * Validates current state and writes audit logs in an atomic transaction.
 */
export async function submitService(
  input: SubmitWorkOrderServiceInput,
): Promise<SubmitWorkOrderServiceOutput> {
  const { workOrderId, actorId, ipAddress } = input;

  return await db.transaction(async (tx) => {
    // 1. Fetch current status of work order
    const wo = await findWorkOrderStatusById(workOrderId, tx);
    if (!wo) {
      throw new NotFoundError("SPK tidak ditemukan");
    }

    // 2. Validate current state is 'ongoing'
    if (wo.status !== "ongoing") {
      throw new InvalidTransitionError("Transisi status tidak diizinkan");
    }

    // 3. Update status to 'ready_to_process' and set submission times
    const updated = await updateWorkOrderStatusToSubmitted(workOrderId, actorId, tx);

    // 4. Log audit trail inside the same transaction
    await auditService.log(tx, {
      userId: actorId,
      module: "work_orders",
      entityType: "work_order",
      entityId: workOrderId,
      action: "submit",
      beforeState: { id: workOrderId, status: "ongoing" },
      afterState: { id: workOrderId, status: "ready_to_process" },
      ipAddress,
    });

    // 5. Invalidate drivers and vehicles autocomplete caches since driver/vehicle are now free (inside transaction for consistency)
    const { invalidateCacheNamespace } = await import("@/lib/cache");
    await invalidateCacheNamespace("mdcache:drivers:*");
    await invalidateCacheNamespace("mdcache:vehicles:*");

    return {
      id: updated.id,
      status: "ready_to_process",
      submitted_at: updated.submittedAt
        ? updated.submittedAt.toISOString()
        : new Date().toISOString(),
    };
  });
}
