import {
  findActiveTravelAllowanceRate,
  findVehicleCategoryById,
  findVehicleCategoryByPlateNumber,
} from "../master-data.repository";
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
      const categoryId = await findVehicleCategoryById(params.vehicle_id);
      if (!categoryId) {
        throw new DomainError("VEHICLE_NOT_FOUND", "Kendaraan tidak ditemukan", 404);
      }
      resolvedCategoryId = categoryId;
    } else if (params.plate_number) {
      const categoryId = await findVehicleCategoryByPlateNumber(params.plate_number);
      if (!categoryId) {
        throw new DomainError("VEHICLE_NOT_FOUND", "Kendaraan tidak ditemukan", 404);
      }
      resolvedCategoryId = categoryId;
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
