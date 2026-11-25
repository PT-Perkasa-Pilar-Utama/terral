import { findTravelAllowanceRatesList } from "../master-data.repository";
import type {
  TravelAllowanceRatesListResponse,
  TravelAllowanceSearchColumn,
} from "./travel-allowance-rates-list.schema";
import { stripDeletedSuffix } from "@/lib/utils";

export async function travelAllowanceRatesListService(params: {
  q: string;
  searchColumns?: TravelAllowanceSearchColumn[] | undefined;
  isActive: boolean;
  page: number;
  limit: number;
}): Promise<TravelAllowanceRatesListResponse> {
  const offset = (params.page - 1) * params.limit;
  const { rows, total } = await findTravelAllowanceRatesList({
    q: params.q,
    searchColumns: params.searchColumns,
    isActive: params.isActive,
    limit: params.limit,
    offset,
  });

  return {
    success: true,
    data: rows.map((row) => ({
      id: row.id ?? "",
      origin_location: {
        id: row.origin_location.id,
        code: stripDeletedSuffix(row.origin_location.code),
        name: stripDeletedSuffix(row.origin_location.name),
      },
      destination_location: {
        id: row.destination_location.id,
        code: stripDeletedSuffix(row.destination_location.code),
        name: stripDeletedSuffix(row.destination_location.name),
      },
      vehicle_category: stripDeletedSuffix(row.vehicle_category),
      amount: row.amount,
      currency: row.currency,
      is_active: row.isActive,
    })),
    meta: {
      page: params.page,
      limit: params.limit,
      total,
    },
  };
}
