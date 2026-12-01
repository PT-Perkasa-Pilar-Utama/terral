import { findCategories } from "../master-data.repository";
import type { Category } from "../master-data.schema";

export type CategoriesListParams = {
  type?: string | undefined;
  q?: string | undefined;
};

export async function categoriesListService(params: CategoriesListParams): Promise<Category[]> {
  const rows = await findCategories({
    type: params.type,
    q: params.q,
    isActive: true,
  });

  return rows.map((row) => ({
    id: row.id ?? "",
    type: row.type as "customer" | "material" | "supplier" | "unit" | "vehicle",
    name: row.name,
    is_active: row.isActive,
  }));
}
