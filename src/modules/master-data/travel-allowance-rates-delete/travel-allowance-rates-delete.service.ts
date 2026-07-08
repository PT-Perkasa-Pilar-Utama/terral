import { db } from "@/db/client";
import { findTravelAllowanceRateById, deleteTravelAllowanceRate } from "../master-data.repository";
import { NotFoundError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";

export type TravelAllowanceRatesDeleteServiceInput = {
  id: string;
  actorId: string;
  ipAddress: string | null;
};

export async function travelAllowanceRatesDeleteService(
  input: TravelAllowanceRatesDeleteServiceInput,
): Promise<{ success: boolean; data: { id: string; is_active: boolean } }> {
  const { id, actorId, ipAddress } = input;

  await db.transaction(async (tx) => {
    // 1. Verify existence
    const current = await findTravelAllowanceRateById(id, tx);
    if (!current || !current.isActive) {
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
        id: current.id,
        origin_location: current.origin_location,
        destination_location: current.destination_location,
        vehicle_category: current.vehicle_category,
        amount: current.amount,
        currency: current.currency,
        is_active: current.isActive,
      },
      afterState: null,
      ipAddress,
    });
  });

  await invalidateCacheNamespace("mdcache:travel-allowance-rates:*");

  return {
    success: true,
    data: {
      id,
      is_active: false,
    },
  };
}
