import { db } from "@/db/client";
import { categories } from "@/db/schema";
import type { CategoryRow } from "@/db/schema";
import { eq, and, ilike } from "drizzle-orm";
import type { QueryClient } from "../master-data.repository";

/**
 * Resolve a category by its type and name (exact, case-insensitive).
 * Translates the category name supplied on the HTTP boundary into the
 * category_id foreign key used by suppliers / customers / materials.
 */
export async function findCategoryByTypeAndName(
  type: string,
  name: string,
  tx?: QueryClient,
): Promise<CategoryRow | undefined> {
  const client = tx ?? db;
  const [row] = await client
    .select()
    .from(categories)
    .where(and(eq(categories.type, type), ilike(categories.name, name)))
    .limit(1);
  return row;
}

/**
 * Find categories matching type and active status.
 */
export async function findCategories(
  params: {
    type?: string | undefined;
    isActive?: boolean | undefined;
  },
  tx?: QueryClient,
): Promise<CategoryRow[]> {
  const client = tx ?? db;
  const conditions = [];

  if (params.isActive !== undefined) {
    conditions.push(eq(categories.isActive, params.isActive));
  }

  if (params.type !== undefined) {
    conditions.push(eq(categories.type, params.type));
  }

  return await client
    .select()
    .from(categories)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(categories.name);
}
