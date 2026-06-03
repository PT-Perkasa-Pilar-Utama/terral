import { db } from "@/db/client";
import { eq } from "drizzle-orm";
import { vehicles } from "@/db/schema";
import { findActiveTravelAllowanceRate } from "../master-data.repository";
import { UnprocessableEntityError, DomainError } from "@/lib/errors";
import type {
  TravelAllowanceRatesLookupQuery,
  TravelAllowanceRatesLookupResponse,
} from "./travel-allowance-rates-lookup.schema";

export async function travelAllowanceRatesLookupService(
  params: TravelAllowanceRatesLookupQuery,
): Promise<TravelAllowanceRatesLookupResponse> {
  let resolvedCategoryId = params.vehicle_category_id;

  if (!resolvedCategoryId) {
    if (params.vehicle_id) {
      const [vehicle] = await db
        .select({ vehicleCategoryId: vehicles.vehicleCategoryId })
        .from(vehicles)
        .where(eq(vehicles.id, params.vehicle_id))
        .limit(1);
      if (!vehicle) {
        throw new DomainError("VEHICLE_NOT_FOUND", "Kendaraan tidak ditemukan", 404);
      }
      resolvedCategoryId = vehicle.vehicleCategoryId;
    } else if (params.plate_number) {
      const [vehicle] = await db
        .select({ vehicleCategoryId: vehicles.vehicleCategoryId })
        .from(vehicles)
        .where(eq(vehicles.plateNumber, params.plate_number))
        .limit(1);
      if (!vehicle) {
        throw new DomainError("VEHICLE_NOT_FOUND", "Kendaraan tidak ditemukan", 404);
      }
      resolvedCategoryId = vehicle.vehicleCategoryId;
    }
  }

  const row = await findActiveTravelAllowanceRate(
    params.origin_location_id,
    params.destination_location_id,
    resolvedCategoryId,
  );

  if (!row) {
    throw new UnprocessableEntityError(
      "TRAVEL_ALLOWANCE_MAPPING_MISSING",
      "Tarif uang jalan tidak ditemukan untuk rute ini",
    );
  }

  return {
    success: true,
    data: {
      amount: Math.round(parseFloat(row.amount)),
      currency: row.currency,
    },
  };
}
