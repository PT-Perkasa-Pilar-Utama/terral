import { findMaterials } from "../master-data.repository";
import { getCached, setCached } from "@/lib/cache";
import type { MaterialSearchColumn, materialsListResponse } from "./materials-list.schema";
import { stripDeletedSuffix } from "@/lib/utils";
import { canonicalizeSearchColumns } from "@/lib/search-columns";

export type MaterialsListParams = {
  q?: string;
  searchColumns?: MaterialSearchColumn[] | undefined;
  isActive?: boolean;
  page?: number;
  limit?: number;
  sortBy?: "code" | "name" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
};

function parseDefaultUnit(val: string | null): "ton" | "m3" | "RIT" | "" {
  if (val === "m3") return "m3";
  if (val === "RIT") return "RIT";
  if (val === "ton") return "ton";
  return "";
}

export async function materialsListService(
  params: MaterialsListParams = {},
): Promise<materialsListResponse> {
  const q = (params.q ?? "").trim();
  const isActive = params.isActive !== false;
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.max(1, Math.min(100, params.limit ?? 20));
  const offset = (page - 1) * limit;
  const colsKey = canonicalizeSearchColumns(params.searchColumns);

  const cacheKey = `mdcache:materials:${q}:${isActive}:${page}:${limit}:${params.sortBy ?? ""}:${params.sortOrder ?? ""}:${colsKey}`;
  const cached = await getCached<materialsListResponse>(cacheKey);
  if (cached) return cached;

  const { rows, total } = await findMaterials({
    q,
    searchColumns: params.searchColumns,
    isActive,
    limit,
    offset,
    sortBy: params.sortBy,
    sortOrder: params.sortOrder,
  });

  const data = rows.map((row) => ({
    id: row.id ?? "",
    code: row.code,
    name: row.name,
    category: stripDeletedSuffix(row.category),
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
