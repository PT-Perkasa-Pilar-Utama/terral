import { db } from "@/db/client";
import {
  findTravelAllowanceRateById,
  findLocationById,
  findCategoryByTypeAndNameOrId,
  findActiveTravelAllowanceRateByTripleKey,
  updateTravelAllowanceRate,
} from "../master-data.repository";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";
import type { TravelAllowanceRatesUpdateRequest } from "./travel-allowance-rates-update.schema";
import type { TravelAllowanceRate } from "../master-data.schema";

export type TravelAllowanceRatesUpdateServiceInput = {
  id: string;
  payload: TravelAllowanceRatesUpdateRequest;
  actorId: string;
  ipAddress: string | null;
};

export async function travelAllowanceRatesUpdateService(
  input: TravelAllowanceRatesUpdateServiceInput,
): Promise<TravelAllowanceRate> {
  const { id, payload, actorId, ipAddress } = input;

  const result = await db.transaction(async (tx) => {
    // 1. Verify existence
    const current = await findTravelAllowanceRateById(id, tx);
    if (!current) {
      throw new NotFoundError("Tarif Uang Jalan tidak ditemukan");
    }

    const patch: {
      originLocationId?: string;
      destinationLocationId?: string;
      vehicleCategoryId?: string;
      amount?: string;
      currency?: string;
    } = {};

    let origin = current.origin_location;
    if (payload.origin_location_id !== undefined) {
      const foundOrigin = await findLocationById(payload.origin_location_id, tx);
      if (!foundOrigin) {
        throw new ValidationError(
          `Lokasi asal dengan ID "${payload.origin_location_id}" tidak ditemukan`,
        );
      }
      patch.originLocationId = payload.origin_location_id;
      origin = { id: foundOrigin.id ?? "", code: foundOrigin.code, name: foundOrigin.name };
    }

    let destination = current.destination_location;
    if (payload.destination_location_id !== undefined) {
      const foundDestination = await findLocationById(payload.destination_location_id, tx);
      if (!foundDestination) {
        throw new ValidationError(
          `Lokasi tujuan dengan ID "${payload.destination_location_id}" tidak ditemukan`,
        );
      }
      patch.destinationLocationId = payload.destination_location_id;
      destination = {
        id: foundDestination.id ?? "",
        code: foundDestination.code,
        name: foundDestination.name,
      };
    }

    if (origin.id === destination.id) {
      throw new ValidationError("Lokasi Asal dan Lokasi Tujuan harus berbeda");
    }

    let vehicleCategoryName = current.vehicle_category;
    if (payload.vehicle_category !== undefined) {
      const category = await findCategoryByTypeAndNameOrId("vehicle", payload.vehicle_category, tx);
      if (!category || !category.id) {
        throw new ValidationError(
          `Kategori kendaraan "${payload.vehicle_category}" tidak ditemukan`,
        );
      }
      patch.vehicleCategoryId = category.id;
      vehicleCategoryName = category.name;
    }

    if (payload.amount !== undefined) {
      patch.amount = payload.amount.toString();
    }
    if (payload.currency !== undefined) {
      patch.currency = payload.currency;
    }

    // 2. Validate uniqueness of the triple key if any key component changed
    const targetOriginId = patch.originLocationId ?? current.originLocationId;
    const targetDestinationId = patch.destinationLocationId ?? current.destinationLocationId;
    const targetVehicleCategoryId = patch.vehicleCategoryId ?? current.vehicleCategoryId;

    if (
      patch.originLocationId !== undefined ||
      patch.destinationLocationId !== undefined ||
      patch.vehicleCategoryId !== undefined
    ) {
      const existing = await findActiveTravelAllowanceRateByTripleKey(
        {
          originLocationId: targetOriginId,
          destinationLocationId: targetDestinationId,
          vehicleCategoryId: targetVehicleCategoryId,
        },
        tx,
      );
      if (existing && existing.id !== id) {
        throw new ConflictError(
          "DUPLICATE_TRAVEL_ALLOWANCE_RULE",
          "Aturan tarif uang jalan aktif untuk rute dan kategori kendaraan ini sudah terdaftar",
        );
      }
    }

    // 3. Perform update
    const updated = await updateTravelAllowanceRate(id, patch, tx);

    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "travel_allowance_rate",
      entityId: id,
      action: "update",
      beforeState: {
        id: current.id,
        origin_location: current.origin_location,
        destination_location: current.destination_location,
        vehicle_category: current.vehicle_category,
        amount: current.amount,
        currency: current.currency,
        is_active: current.isActive,
      },
      afterState: {
        id: updated.id,
        origin_location: origin,
        destination_location: destination,
        vehicle_category: vehicleCategoryName,
        amount: updated.amount,
        currency: updated.currency,
        is_active: updated.isActive,
      },
      ipAddress,
    });

    return {
      id: updated.id ?? "",
      origin_location: origin,
      destination_location: destination,
      vehicle_category: vehicleCategoryName,
      amount: updated.amount,
      currency: updated.currency,
      is_active: updated.isActive,
    };
  });

  await invalidateCacheNamespace("mdcache:travel-allowance-rates:*");

  return result;
}
