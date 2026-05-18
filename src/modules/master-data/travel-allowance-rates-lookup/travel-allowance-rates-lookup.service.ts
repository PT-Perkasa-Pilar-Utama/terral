import { masterDataRepository } from "../master-data.repository";
import { UnprocessableEntityError } from "@/lib/errors";
import type {
  TravelAllowanceRatesLookupQuery,
  TravelAllowanceRatesLookupResponse,
} from "./travel-allowance-rates-lookup.schema";

export async function travelAllowanceRatesLookupService(
  params: TravelAllowanceRatesLookupQuery,
): Promise<TravelAllowanceRatesLookupResponse> {
  const row = await masterDataRepository.findActiveTravelAllowanceRate(
    params.origin_location_id,
    params.destination_location_id,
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
