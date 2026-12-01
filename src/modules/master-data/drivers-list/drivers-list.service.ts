import { findDrivers } from "../master-data.repository";
import { getCached, setCached } from "@/lib/cache";
import type { DriverSearchColumn, driversListResponse } from "./drivers-list.schema";
import { canonicalizeSearchColumns } from "@/lib/search-columns";

export type DriversListParams = {
  q?: string;
  searchColumns?: DriverSearchColumn[] | undefined;
  isActive?: boolean;
  page?: number;
  limit?: number;
  exclude_ongoing?: boolean;
  sortBy?: "code" | "name" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
};

export async function driversListService(
  params: DriversListParams = {},
): Promise<driversListResponse> {
  const q = (params.q ?? "").trim();
  const isActive = params.isActive !== false;
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.max(1, Math.min(100, params.limit ?? 20));
  const excludeOngoing = !!params.exclude_ongoing;
  const offset = (page - 1) * limit;

  const colsKey = canonicalizeSearchColumns(params.searchColumns);

  const cacheKey = `mdcache:drivers:${q}:${isActive}:${page}:${limit}:${excludeOngoing}:${params.sortBy ?? ""}:${params.sortOrder ?? ""}:${colsKey}`;
  const cached = await getCached<driversListResponse>(cacheKey);
  if (cached) return cached;

  const { rows, total } = await findDrivers({
    q,
    searchColumns: params.searchColumns,
    isActive,
    limit,
    offset,
    excludeOngoing,
    sortBy: params.sortBy,
    sortOrder: params.sortOrder,
  });

  const data = rows.map((row) => ({
    id: row.id ?? "",
    code: row.code ?? "",
    name: row.name ?? "",
    id_card_number: row.idCardNumber ?? null,
    driver_license_number: row.driverLicenseNumber ?? null,
    phone: row.phone ?? null,
    is_active: row.isActive ?? false,
    created_at: (row.createdAt ?? new Date()).toISOString(),
    updated_at: (row.updatedAt ?? new Date()).toISOString(),
  }));

  const response: driversListResponse = {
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
