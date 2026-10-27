import { and, inArray, like, sql } from "drizzle-orm";
import { vehicles, voucherRedemptions, workOrders } from "../schema";
import { SEED_PREFIX } from "./constants";
import type { SeedTx } from "./db-types";
import { ALL_VEHICLES } from "./vehicles";

export async function cleanSeed(tx: SeedTx): Promise<{ workOrders: number; vehicles: number }> {
  const seeded = tx
    .select({ id: workOrders.id })
    .from(workOrders)
    .where(like(workOrders.deliveryNoteNumber, `${SEED_PREFIX}%`));

  // voucher_redemptions has no ON DELETE CASCADE, so it must go first.
  await tx.delete(voucherRedemptions).where(inArray(voucherRedemptions.workOrderId, seeded));
  const removedOrders = await tx
    .delete(workOrders)
    .where(inArray(workOrders.id, seeded))
    .returning({ id: workOrders.id });

  const qaPlates = ALL_VEHICLES.filter((v) => v.createdByScript).map((v) => v.plate);
  // Skip any QA vehicle that a non-seed SPK has picked up in the meantime.
  const removedVehicles = await tx
    .delete(vehicles)
    .where(
      and(
        inArray(vehicles.plateNumber, qaPlates),
        sql`not exists (select 1 from ${workOrders} where ${workOrders.vehicleId} = ${vehicles.id})`,
      ),
    )
    .returning({ id: vehicles.id });
  return { workOrders: removedOrders.length, vehicles: removedVehicles.length };
}
