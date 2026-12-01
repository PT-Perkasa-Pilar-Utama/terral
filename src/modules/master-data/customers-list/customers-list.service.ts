import { findCustomers } from "../master-data.repository";
import { getCached, setCached } from "@/lib/cache";
import type { customersListResponse } from "./customers-list.schema";
import { stripDeletedSuffix } from "@/lib/utils";

export type CustomersListParams = {
  q?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
  sortBy?: "code" | "name" | "inisial" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
};

export async function customersListService(
  params: CustomersListParams = {},
): Promise<customersListResponse> {
  const q = (params.q ?? "").trim();
  const isActive = params.isActive !== false;
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.max(1, Math.min(100, params.limit ?? 20));
  const offset = (page - 1) * limit;

  const cacheKey = `mdcache:customers:${q}:${isActive}:${page}:${limit}:${params.sortBy ?? ""}:${params.sortOrder ?? ""}`;
  const cached = await getCached<customersListResponse>(cacheKey);
  if (cached) return cached;

  const { rows, total } = await findCustomers({
    q,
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
    inisial: row.inisial,
    category: stripDeletedSuffix(row.category),
    is_active: row.isActive,
    created_at: (row.createdAt ?? new Date()).toISOString(),
    updated_at: (row.updatedAt ?? new Date()).toISOString(),
  }));

  const response: customersListResponse = {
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
