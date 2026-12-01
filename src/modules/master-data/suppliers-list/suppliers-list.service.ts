import { findSuppliers } from "../master-data.repository";
import type { SuppliersListQuery, SuppliersListResponse } from "./suppliers-list.schema";
import { stripDeletedSuffix } from "@/lib/utils";

export async function suppliersListService(
  query: SuppliersListQuery,
): Promise<SuppliersListResponse> {
  const { q, is_active, page, limit, sortBy, sortOrder } = query;

  const offset = (page - 1) * limit;

  const { rows, total } = await findSuppliers({
    q,
    isActive: is_active,
    limit,
    offset,
    sortBy,
    sortOrder,
  });

  return {
    success: true,
    data: rows.map((row) => ({
      id: row.id ?? "",
      code: row.code,
      name: row.name,
      inisial: row.inisial,
      category: stripDeletedSuffix(row.category),
      is_active: row.isActive,
      created_at: (row.createdAt ?? new Date()).toISOString(),
      updated_at: (row.updatedAt ?? new Date()).toISOString(),
    })),
    meta: {
      page,
      limit,
      total,
    },
  };
}
