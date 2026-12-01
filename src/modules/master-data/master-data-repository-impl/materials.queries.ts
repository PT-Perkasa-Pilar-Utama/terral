import { db } from "@/db/client";
import { materials, categories } from "@/db/schema";
import type { MaterialRow } from "@/db/schema";
import { eq, and, or, ilike, count, desc, asc, getTableColumns } from "drizzle-orm";
import type { QueryClient, Tx } from "../master-data.repository";
import { buildScopedTokenSearch } from "@/lib/search-columns";
import type { MaterialSearchColumn } from "../materials-list/materials-list.schema";
import { MATERIALS_SEARCH_COLUMNS } from "../materials-list/materials-list.schema";

// Read rows expose the category *name* (joined from categories) so HTTP
// responses keep returning `category` while the table stores category_id.
export type MaterialWithCategory = MaterialRow & { category: string };
const materialColumnsWithCategory = { ...getTableColumns(materials), category: categories.name };

/**
 * Find materials matching query and active status filters, paginated.
 */
export async function findMaterials(
  params: {
    q: string;
    searchColumns?: MaterialSearchColumn[] | undefined;
    isActive: boolean;
    limit: number;
    offset: number;
    sortBy?: "code" | "name" | undefined;
    sortOrder?: "asc" | "desc" | undefined;
  },
  tx?: QueryClient,
): Promise<{ rows: MaterialWithCategory[]; total: number }> {
  const client = tx ?? db;
  const conditions = [eq(materials.isActive, params.isActive)];

  const tokenCond = buildScopedTokenSearch(
    params.q,
    {
      code: (t) => ilike(materials.code, `%${t}%`),
      name: (t) => ilike(materials.name, `%${t}%`),
      category: (t) => ilike(categories.name, `%${t}%`),
    },
    MATERIALS_SEARCH_COLUMNS,
    params.searchColumns,
  );
  if (tokenCond) conditions.push(tokenCond);

  const [totalRow] = await client
    .select({ count: count() })
    .from(materials)
    .innerJoin(categories, eq(materials.categoryId, categories.id))
    .where(and(...conditions));

  const sortOrder = params.sortOrder ?? "asc";
  let primarySort;
  if (params.sortBy === "name") {
    primarySort = sortOrder === "desc" ? desc(materials.name) : asc(materials.name);
  } else if (params.sortBy === "code") {
    primarySort = sortOrder === "desc" ? desc(materials.code) : asc(materials.code);
  } else {
    primarySort = asc(materials.code);
  }

  const rows = await client
    .select(materialColumnsWithCategory)
    .from(materials)
    .innerJoin(categories, eq(materials.categoryId, categories.id))
    .where(and(...conditions))
    .orderBy(primarySort, asc(materials.code))
    .limit(params.limit)
    .offset(params.offset);

  return { rows, total: totalRow?.count ?? 0 };
}

/**
 * Find material by ID.
 */
export async function findMaterialById(
  id: string,
  tx?: QueryClient,
): Promise<MaterialWithCategory | undefined> {
  const client = tx ?? db;
  const [row] = await client
    .select(materialColumnsWithCategory)
    .from(materials)
    .innerJoin(categories, eq(materials.categoryId, categories.id))
    .where(eq(materials.id, id))
    .limit(1);
  return row;
}

/**
 * Find material by Code.
 */
export async function findMaterialByCode(
  code: string,
  tx?: QueryClient,
): Promise<MaterialRow | undefined> {
  const client = tx ?? db;
  const [row] = await client
    .select()
    .from(materials)
    .where(and(ilike(materials.code, code), eq(materials.isActive, true)))
    .limit(1);
  return row;
}

/**
 * Find active material by Name (exact, case-insensitive).
 */
export async function findMaterialByName(
  name: string,
  tx?: QueryClient,
): Promise<MaterialRow | undefined> {
  const client = tx ?? db;
  const [row] = await client
    .select()
    .from(materials)
    .where(and(ilike(materials.name, name), eq(materials.isActive, true)))
    .limit(1);
  return row;
}

/**
 * Find active materials.
 */
export async function findActiveMaterials(tx?: QueryClient): Promise<MaterialWithCategory[]> {
  const client = tx ?? db;
  return await client
    .select(materialColumnsWithCategory)
    .from(materials)
    .innerJoin(categories, eq(materials.categoryId, categories.id))
    .where(eq(materials.isActive, true))
    .orderBy(materials.code);
}

/**
 * Find materials by exact codes (case-insensitive).
 */
export async function findMaterialsByCodes(
  codes: string[],
  tx?: QueryClient,
): Promise<MaterialRow[]> {
  if (codes.length === 0) return [];
  const client = tx ?? db;
  const conditions = codes.map((c) => ilike(materials.code, c));
  return await client
    .select()
    .from(materials)
    .where(and(or(...conditions), eq(materials.isActive, true)));
}

/**
 * Find materials by exact names (case-insensitive).
 */
export async function findMaterialsByNames(
  names: string[],
  tx?: QueryClient,
): Promise<MaterialRow[]> {
  if (names.length === 0) return [];
  const client = tx ?? db;
  const conditions = names.map((n) => ilike(materials.name, n));
  return await client
    .select()
    .from(materials)
    .where(and(or(...conditions), eq(materials.isActive, true)));
}

/**
 * Insert a new material inside transaction.
 */
export async function insertMaterial(
  input: {
    code: string;
    name: string;
    categoryId: string;
    defaultUnit: "ton" | "m3" | "RIT" | "";
  },
  tx: Tx,
): Promise<MaterialRow> {
  const [row] = await tx
    .insert(materials)
    .values({
      code: input.code,
      name: input.name,
      categoryId: input.categoryId,
      defaultUnit: input.defaultUnit,
      isActive: true,
    })
    .returning();

  if (!row) {
    throw new Error("Failed to insert material");
  }
  return row;
}

/**
 * Update a material inside transaction.
 */
export async function updateMaterial(
  id: string,
  patch: {
    code?: string;
    name?: string;
    categoryId?: string;
    defaultUnit?: "ton" | "m3" | "RIT" | "";
  },
  tx: Tx,
): Promise<MaterialRow> {
  const [row] = await tx
    .update(materials)
    .set({
      ...patch,
      updatedAt: new Date(),
    })
    .where(eq(materials.id, id))
    .returning();

  if (!row) {
    throw new Error("Failed to update material");
  }
  return row;
}

export async function deleteMaterial(
  id: string,
  tx: Tx,
  customSuffix?: string,
): Promise<MaterialRow> {
  const [current] = await tx
    .select({ code: materials.code })
    .from(materials)
    .where(eq(materials.id, id))
    .limit(1);

  const suffix = customSuffix ?? `_d_${Date.now().toString(36)}_${id.slice(0, 4)}`;
  const updatedCode = current
    ? current.code.slice(0, 20 - suffix.length) + suffix
    : `del_${id.slice(0, 10)}`;

  const [row] = await tx
    .update(materials)
    .set({
      code: updatedCode,
      isActive: false,
      updatedAt: new Date(),
    })
    .where(eq(materials.id, id))
    .returning();

  if (!row) {
    throw new Error("Failed to delete material");
  }
  return row;
}
