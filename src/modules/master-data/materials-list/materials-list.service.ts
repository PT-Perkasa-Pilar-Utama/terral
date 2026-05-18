import { masterDataRepository } from "../master-data.repository";
import { getCached, setCached } from "@/lib/cache";
import type { materialsListResponse } from "./materials-list.schema";

export type MaterialsListParams = {
  q?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
};

function parseDefaultUnit(val: string | null): "ton" | "m3" {
  if (val === "m3") return "m3";
  return "ton";
}

export async function materialsListService(
  params: MaterialsListParams = {},
): Promise<materialsListResponse> {
  const q = (params.q ?? "").trim();
  const isActive = params.isActive !== false;
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.max(1, Math.min(100, params.limit ?? 20));
  const offset = (page - 1) * limit;

  const cacheKey = `mdcache:materials:${q}:${isActive}:${page}:${limit}`;
  const cached = await getCached<materialsListResponse>(cacheKey);
  if (cached) return cached;

  const { rows, total } = await masterDataRepository.findMaterials({
    q,
    isActive,
    limit,
    offset,
  });

  const data = rows.map((row) => ({
    id: row.id ?? "",
    code: row.code,
    name: row.name,
    default_unit: parseDefaultUnit(row.defaultUnit),
    is_active: row.isActive,
    created_at: (row.createdAt ?? new Date()).toISOString(),
    updated_at: (row.updatedAt ?? new Date()).toISOString(),
  }));

  const response: materialsListResponse = {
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
