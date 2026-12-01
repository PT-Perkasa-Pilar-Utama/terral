import { findLocations } from "../master-data.repository";
import { getCached, setCached } from "@/lib/cache";
import type { LocationSearchColumn, locationsListResponse } from "./locations-list.schema";
import { canonicalizeSearchColumns } from "@/lib/search-columns";

export type LocationsListParams = {
  q?: string;
  searchColumns?: LocationSearchColumn[] | undefined;
  isActive?: boolean;
  page?: number;
  limit?: number;
  type?: string;
  sortBy?: "code" | "name" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
};

function parseLocationType(val: string | null): "origin" | "destination" | "bidirectional" {
  if (val === "origin") return "origin";
  if (val === "destination") return "destination";
  return "bidirectional";
}

export async function locationsListService(
  params: LocationsListParams = {},
): Promise<locationsListResponse> {
  const q = (params.q ?? "").trim();
  const isActive = params.isActive !== false;
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.max(1, Math.min(100, params.limit ?? 20));
  const offset = (page - 1) * limit;
  const typeStr = (params.type ?? "").trim();

  const colsKey = canonicalizeSearchColumns(params.searchColumns);

  const cacheKey = `mdcache:locations:${q}:${isActive}:${typeStr}:${page}:${limit}:${params.sortBy ?? ""}:${params.sortOrder ?? ""}:${colsKey}`;
  const cached = await getCached<locationsListResponse>(cacheKey);
  if (cached) return cached;

  const allowedTypes = ["origin", "destination", "bidirectional"];
  const types = typeStr
    .split(",")
    .map((t) => t.trim())
    .filter((t): t is "origin" | "destination" | "bidirectional" => allowedTypes.includes(t));

  const { rows, total } = await findLocations({
    q,
    searchColumns: params.searchColumns,
    isActive,
    types,
    limit,
    offset,
    sortBy: params.sortBy,
    sortOrder: params.sortOrder,
  });

  const data = rows.map((row) => ({
    id: row.id ?? "",
    code: row.code,
    name: row.name,
    type: parseLocationType(row.type),
    is_active: row.isActive,
    created_at: (row.createdAt ?? new Date()).toISOString(),
    updated_at: (row.updatedAt ?? new Date()).toISOString(),
  }));

  const response: locationsListResponse = {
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
