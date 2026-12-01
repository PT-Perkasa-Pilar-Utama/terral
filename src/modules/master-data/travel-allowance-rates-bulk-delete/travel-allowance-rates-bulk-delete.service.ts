import { db } from "@/db/client";
import { findTravelAllowanceRateById, deleteTravelAllowanceRate } from "../master-data.repository";
import { NotFoundError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCascadeCache } from "@/lib/cache";

export type TravelAllowanceRatesBulkDeleteServiceInput = {
  ids: string[];
  actorId: string;
  ipAddress: string | null;
};

export type TravelAllowanceRatesBulkDeleteServiceResult = {
  count: number;
  ids: string[];
};

export async function travelAllowanceRatesBulkDeleteService(
  input: TravelAllowanceRatesBulkDeleteServiceInput,
): Promise<TravelAllowanceRatesBulkDeleteServiceResult> {
  const { ids, actorId, ipAddress } = input;
  const uniqueIds = Array.from(new Set(ids));

  if (uniqueIds.length === 0) {
    return { count: 0, ids: [] };
  }

  await db.transaction(async (tx) => {
    for (const id of uniqueIds) {
      // 1. Verify existence and active status
      const rate = await findTravelAllowanceRateById(id, tx);
      if (!rate || !rate.isActive) {
        throw new NotFoundError("Tarif Uang Jalan tidak ditemukan");
      }

      // 2. Perform soft delete
      await deleteTravelAllowanceRate(id, tx);

      // 3. Write audit log
      await auditService.log(tx, {
        userId: actorId,
        module: "master_data",
        entityType: "travel_allowance_rate",
        entityId: id,
        action: "delete",
        beforeState: {
          id: rate.id,
          origin_location: rate.origin_location,
          destination_location: rate.destination_location,
          vehicle_category: rate.vehicle_category,
          amount: rate.amount,
          currency: rate.currency,
          is_active: rate.isActive,
        },
        afterState: null,
        ipAddress,
      });
    }
  });

  try {
    await invalidateCascadeCache("travel-allowance-rates");
  } catch {
    // Fail-silent
  }

  return {
    count: uniqueIds.length,
    ids: uniqueIds,
  };
}
