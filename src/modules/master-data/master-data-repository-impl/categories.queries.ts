import { db } from "@/db/client";
import { categories } from "@/db/schema";
import type { CategoryRow } from "@/db/schema";
import { eq, and, or, ilike, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import type { QueryClient, Tx } from "../master-data.repository";
import { CATEGORY_TYPE_LABELS, CATEGORY_TYPE_SORT_ORDER } from "@terral/shared";
import { tokenizeSearch } from "@/lib/utils";

/**
 * Resolve a category by its type and name or ID (exact, case-insensitive).
 * Translates the category name or UUID supplied on the HTTP boundary into the
 * category_id foreign key used by suppliers / customers / materials.
 */
export async function findCategoryByTypeAndNameOrId(
  type: string,
  nameOrId: string,
  tx?: QueryClient,
): Promise<CategoryRow | undefined> {
  const client = tx ?? db;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(nameOrId);
  const condition = isUuid
    ? and(eq(categories.type, type), eq(categories.id, nameOrId))
    : and(eq(categories.type, type), ilike(categories.name, nameOrId));

  const [row] = await client.select().from(categories).where(condition).limit(1);
  return row;
}

/**
 * Build tokenized free-order search predicate across category name, raw type,
 * and UI display label (`CATEGORY_TYPE_LABELS`).
 */
export function buildCategoryTokenSearch(query: string): SQL | undefined {
  const tokens = tokenizeSearch(query);
  if (tokens.length === 0) return undefined;

  const typeLabelChunks = [sql`CASE ${categories.type}`];
  for (const [categoryType, label] of Object.entries(CATEGORY_TYPE_LABELS)) {
    typeLabelChunks.push(sql`WHEN ${categoryType} THEN ${label}`);
  }
  typeLabelChunks.push(sql`ELSE ${categories.type} END`);
  const typeLabelSql = sql.join(typeLabelChunks, sql` `);

  return and(
    ...tokens.map((t) =>
      or(
        ilike(categories.name, `%${t}%`),
        ilike(categories.type, `%${t}%`),
        ilike(typeLabelSql, `%${t}%`),
      ),
    ),
  );
}

/**
 * Find categories matching type, tokenized query, and active status.
 */
export async function findCategories(
  params: {
    type?: string | undefined;
    q?: string | undefined;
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

  const tokenCond = buildCategoryTokenSearch(params.q ?? "");
  if (tokenCond) {
    conditions.push(tokenCond);
  }

  const sortSqlChunks = [sql`CASE ${categories.type}`];
  for (const [type, rank] of Object.entries(CATEGORY_TYPE_SORT_ORDER)) {
    sortSqlChunks.push(sql`WHEN ${type} THEN ${rank}`);
  }
  sortSqlChunks.push(sql`ELSE 99 END`);
  const sortOrderSql = sql.join(sortSqlChunks, sql` `);

  return await client
    .select()
    .from(categories)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(sortOrderSql, categories.name);
}

export async function findCategoryById(
  id: string,
  tx?: QueryClient,
): Promise<CategoryRow | undefined> {
  const client = tx ?? db;
  const [row] = await client.select().from(categories).where(eq(categories.id, id)).limit(1);
  return row;
}

export async function findCategoryByTypeAndName(
  type: string,
  name: string,
  tx?: QueryClient,
): Promise<CategoryRow | undefined> {
  const client = tx ?? db;
  const [row] = await client
    .select()
    .from(categories)
    .where(
      and(eq(categories.type, type), ilike(categories.name, name), eq(categories.isActive, true)),
    )
    .limit(1);
  return row;
}

export async function insertCategory(
  input: { type: string; name: string },
  tx: Tx,
): Promise<CategoryRow> {
  const [row] = await tx
    .insert(categories)
    .values({
      type: input.type,
      name: input.name,
      isActive: true,
    })
    .returning();

  if (!row) {
    throw new Error("Failed to insert category");
  }
  return row;
}

export async function updateCategory(
  id: string,
  patch: { type?: string; name?: string },
  tx: Tx,
): Promise<CategoryRow> {
  const [row] = await tx
    .update(categories)
    .set({
      ...patch,
      updatedAt: new Date(),
    })
    .where(eq(categories.id, id))
    .returning();

  if (!row) {
    throw new Error("Failed to update category");
  }
  return row;
}

export async function deleteCategory(
  id: string,
  tx: Tx,
  customSuffix?: string,
): Promise<CategoryRow> {
  const [current] = await tx
    .select({ name: categories.name })
    .from(categories)
    .where(eq(categories.id, id))
    .limit(1);

  const suffix = customSuffix ?? `_d_${Date.now().toString(36)}_${id.slice(0, 4)}`;
  const updatedName = current
    ? current.name.slice(0, 50 - suffix.length) + suffix
    : `del_${id.slice(0, 10)}`;

  const [row] = await tx
    .update(categories)
    .set({
      name: updatedName,
      isActive: false,
      updatedAt: new Date(),
    })
    .where(eq(categories.id, id))
    .returning();

  if (!row) {
    throw new Error("Failed to delete category");
  }
  return row;
}
