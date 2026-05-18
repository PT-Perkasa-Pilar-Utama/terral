import { masterDataRepository } from "../master-data.repository";
import { getCached, setCached } from "@/lib/cache";
import type { vehiclesListResponse } from "./vehicles-list.schema";

export type VehiclesListParams = {
  q?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
};

function parseVehicleType(val: string | null): "internal" | "external" {
  if (val === "external") return "external";
  return "internal";
}

export async function vehiclesListService(
  params: VehiclesListParams = {},
): Promise<vehiclesListResponse> {
  const q = (params.q ?? "").trim();
  const isActive = params.isActive !== false;
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.max(1, Math.min(100, params.limit ?? 20));
  const offset = (page - 1) * limit;

  const cacheKey = `mdcache:vehicles:${q}:${isActive}:${page}:${limit}`;
  const cached = await getCached<vehiclesListResponse>(cacheKey);
  if (cached) return cached;

  const { rows, total } = await masterDataRepository.findAvailableVehicles({
    q,
    isActive,
    limit,
    offset,
  });

  const data = rows.map((row) => ({
    id: row.id ?? "",
    plate_number: row.plateNumber ?? "",
    vehicle_type: parseVehicleType(row.vehicleType),
    capacity: row.capacity ?? null,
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
