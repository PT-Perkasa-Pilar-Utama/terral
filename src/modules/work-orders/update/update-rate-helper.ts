import { UnprocessableEntityError } from "@/lib/errors";
import {
  findActiveTravelAllowanceRate,
  findVehicleCategoryById,
} from "@/modules/master-data/master-data.repository";
import type { UpdateWorkOrderRequest } from "./update.schema";
import type { WorkOrderDetailRepositoryRow } from "../work-orders.repository";

export async function resolveUpdatedAllowanceAmount(
  payload: UpdateWorkOrderRequest,
  currentWo: WorkOrderDetailRepositoryRow,
  actorRole: "fieldman_1" | "fieldman_2" | "super_admin",
): Promise<{ newHasTravelAllowance: boolean; newAmount: number }> {
  const newHasTravelAllowance = payload.has_travel_allowance ?? currentWo.hasTravelAllowance;
  let newAmount =
    payload.travel_allowance_amount !== undefined
      ? payload.travel_allowance_amount
      : Number(currentWo.travelAllowanceAmount);

  // fieldman_2 cannot change has_travel_allowance (not in editable fields for ready_to_process),
  // so skip recalculation and preserve the approved amount.
  if (actorRole !== "fieldman_2") {
    if (newHasTravelAllowance) {
      const originId = payload.origin_location_id ?? currentWo.originLocation.id;
      const destId = payload.destination_location_id ?? currentWo.destinationLocation.id;
      const locChanged =
        (payload.origin_location_id !== undefined &&
          payload.origin_location_id !== currentWo.originLocation.id) ||
        (payload.destination_location_id !== undefined &&
          payload.destination_location_id !== currentWo.destinationLocation.id);
      const vehicleChanged =
        payload.vehicle_id !== undefined && payload.vehicle_id !== currentWo.vehicle.id;
      const toggledToTrue = payload.has_travel_allowance === true && !currentWo.hasTravelAllowance;

      if (
        (locChanged || vehicleChanged || toggledToTrue) &&
        payload.travel_allowance_amount === undefined
      ) {
        const vehicleId = payload.vehicle_id ?? currentWo.vehicle.id;
        const categoryId = await findVehicleCategoryById(vehicleId);
        const rate = await findActiveTravelAllowanceRate(originId, destId, categoryId ?? undefined);
        if (!rate) {
          throw new UnprocessableEntityError(
            "TRAVEL_ALLOWANCE_MAPPING_MISSING",
            "Tarif uang jalan tidak ditemukan untuk rute ini",
          );
        }
        newAmount = Number(rate.amount);
      }
    } else {
      newAmount = 0;
    }
  }

  return { newHasTravelAllowance, newAmount };
}
