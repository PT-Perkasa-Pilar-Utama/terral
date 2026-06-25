import { db } from "@/db/client";
import { categories } from "@/db/schema";
import type { CategoryRow } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import type { QueryClient } from "../master-data.repository";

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
