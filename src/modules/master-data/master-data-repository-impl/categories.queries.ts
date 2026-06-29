import { db } from "@/db/client";
import { categories } from "@/db/schema";
import type { CategoryRow } from "@/db/schema";
import { eq, and, or, ilike } from "drizzle-orm";
import type { QueryClient } from "../master-data.repository";

/**
 * Resolve a category by its type and name or ID (exact, case-insensitive).
 * Translates the category name or UUID supplied on the HTTP boundary into the
 * category_id foreign key used by suppliers / customers / materials.
 */
export async function findCategoryByTypeAndName(
  type: string,
  nameOrId: string,
  tx?: QueryClient,
): Promise<CategoryRow | undefined> {
  const client = tx ?? db;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(nameOrId);
  const condition = isUuid
    ? and(
        eq(categories.type, type),
        or(eq(categories.id, nameOrId), ilike(categories.name, nameOrId)),
      )
    : and(eq(categories.type, type), ilike(categories.name, nameOrId));

  const [row] = await client.select().from(categories).where(condition).limit(1);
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
