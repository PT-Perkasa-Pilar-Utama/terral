import { db } from "@/db/client";
import {
  findLocationById,
  findCategoryByTypeAndNameOrId,
  findActiveTravelAllowanceRateByTripleKey,
  insertTravelAllowanceRate,
  findTravelAllowanceRateById,
} from "../master-data.repository";
import { ConflictError, ValidationError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";
import type { TravelAllowanceRatesCreateRequest } from "./travel-allowance-rates-create.schema";
import type { TravelAllowanceRate } from "../master-data.schema";

export type TravelAllowanceRatesCreateServiceInput = {
  payload: TravelAllowanceRatesCreateRequest;
  actorId: string;
  ipAddress: string | null;
};

export async function travelAllowanceRatesCreateService(
  input: TravelAllowanceRatesCreateServiceInput,
): Promise<TravelAllowanceRate> {
  const { payload, actorId, ipAddress } = input;

  const result = await db.transaction(async (tx) => {
    // 1. Verify origin and destination locations exist
    const origin = await findLocationById(payload.origin_location_id, tx);
    if (!origin) {
      throw new ValidationError(
        `Lokasi asal dengan ID "${payload.origin_location_id}" tidak ditemukan`,
      );
    }

    const destination = await findLocationById(payload.destination_location_id, tx);
    if (!destination) {
      throw new ValidationError(
        `Lokasi tujuan dengan ID "${payload.destination_location_id}" tidak ditemukan`,
      );
    }

    if (payload.origin_location_id === payload.destination_location_id) {
      throw new ValidationError("Lokasi Asal dan Lokasi Tujuan harus berbeda");
    }

    // 2. Resolve vehicle category name to categoryId
    const category = await findCategoryByTypeAndNameOrId("vehicle", payload.vehicle_category, tx);
    if (!category || !category.id) {
      throw new ValidationError(`Kategori kendaraan "${payload.vehicle_category}" tidak ditemukan`);
    }

    // 3. Enforce triple-key uniqueness where is_active = true
    const existing = await findActiveTravelAllowanceRateByTripleKey(
      {
        originLocationId: payload.origin_location_id,
        destinationLocationId: payload.destination_location_id,
        vehicleCategoryId: category.id,
      },
      tx,
    );

    if (existing) {
      throw new ConflictError(
        "DUPLICATE_TRAVEL_ALLOWANCE_RULE",
        "Aturan tarif uang jalan aktif untuk rute dan kategori kendaraan ini sudah terdaftar",
      );
    }

    // 4. Insert rate
    const newRate = await insertTravelAllowanceRate(
      {
        originLocationId: payload.origin_location_id,
        destinationLocationId: payload.destination_location_id,
        vehicleCategoryId: category.id,
        amount: payload.amount.toString(),
        currency: payload.currency || "IDR",
      },
      tx,
    );

    const rateId = newRate.id ?? "";

    // 5. Fetch fully joined record to write in audit and return
    const rateWithRelations = await findTravelAllowanceRateById(rateId, tx);
    if (!rateWithRelations) {
      throw new Error("Failed to retrieve created travel allowance rate");
    }

    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "travel_allowance_rate",
      entityId: rateId,
      action: "create",
      beforeState: null,
      afterState: {
        id: rateId,
        origin_location: {
          id: origin.id ?? "",
          code: origin.code,
          name: origin.name,
        },
        destination_location: {
          id: destination.id ?? "",
          code: destination.code,
          name: destination.name,
        },
        vehicle_category: category.name,
        amount: newRate.amount,
        currency: newRate.currency,
        is_active: newRate.isActive,
      },
      ipAddress,
    });

    return {
      id: rateId,
      origin_location: {
        id: origin.id ?? "",
        code: origin.code,
        name: origin.name,
      },
      destination_location: {
        id: destination.id ?? "",
        code: destination.code,
        name: destination.name,
      },
      vehicle_category: category.name,
      amount: newRate.amount,
      currency: newRate.currency,
      is_active: newRate.isActive,
    };
  });

  await invalidateCacheNamespace("mdcache:travel-allowance-rates:*");

  return result;
}
