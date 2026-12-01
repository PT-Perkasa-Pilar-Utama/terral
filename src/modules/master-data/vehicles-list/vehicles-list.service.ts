import { findVehicles } from "../master-data.repository";
import { getCached, setCached } from "@/lib/cache";
import type { VehicleSearchColumn, vehiclesListResponse } from "./vehicles-list.schema";
import { stripDeletedSuffix } from "@/lib/utils";
import { canonicalizeSearchColumns } from "@/lib/search-columns";

export type VehiclesListParams = {
  q?: string;
  searchColumns?: VehicleSearchColumn[] | undefined;
  isActive?: boolean;
  page?: number;
  limit?: number;
  exclude_ongoing?: boolean;
  vehicle_type?: "internal" | "external" | undefined;
  sortBy?: "plate_number" | "volume" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
};

export async function vehiclesListService(
  params: VehiclesListParams = {},
): Promise<vehiclesListResponse> {
  const q = (params.q ?? "").trim();
  const isActive = params.isActive !== false;
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.max(1, Math.min(100, params.limit ?? 20));
  const excludeOngoing = !!params.exclude_ongoing;
  const vehicleType = params.vehicle_type;
  const offset = (page - 1) * limit;
  const colsKey = canonicalizeSearchColumns(params.searchColumns);

  const cacheKey = `mdcache:vehicles:${q}:${isActive}:${page}:${limit}:${excludeOngoing}:${vehicleType ?? ""}:${params.sortBy ?? ""}:${params.sortOrder ?? ""}:${colsKey}`;
  const cached = await getCached<vehiclesListResponse>(cacheKey);
  if (cached) return cached;

  const { rows, total } = await findVehicles({
    q,
    searchColumns: params.searchColumns,
    isActive,
    limit,
    offset,
    excludeOngoing,
    vehicleType,
    sortBy: params.sortBy,
    sortOrder: params.sortOrder,
  });

  const data = rows.map((row) => ({
    id: row.id ?? "",
    plate_number: row.plateNumber ?? "",
    vehicle_type: row.vehicleType as "internal" | "external",
    vehicle_category: stripDeletedSuffix(row.category),
    length_cm: row.length,
    width_cm: row.width,
    height_cm: row.height,
    volume_m3: row.volume ? parseFloat(row.volume) : null,
    supplier_id: row.supplierId,
    supplier_name: row.supplierName,
    capacity: row.capacity,
    is_active: row.isActive ?? false,
    created_at: (row.createdAt ?? new Date()).toISOString(),
    updated_at: (row.updatedAt ?? new Date()).toISOString(),
  }));

  const response: vehiclesListResponse = {
    success: true,
    data,
    meta: {
      page,
      limit,
      total,
    },
  };

  await setCached(cacheKey, response, 60);

  return response;
}
