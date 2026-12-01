import { db } from "@/db/client";
import { suppliers, categories } from "@/db/schema";
import type { SupplierRow } from "@/db/schema";
import { eq, and, or, ilike, count, desc, asc, getTableColumns, sql } from "drizzle-orm";
import type { QueryClient, Tx } from "../master-data.repository";
import { tokenizeSearch } from "@/lib/utils";

export type SupplierWithCategory = SupplierRow & { category: string };
const supplierColumnsWithCategory = { ...getTableColumns(suppliers), category: categories.name };

export async function findSuppliers(
  params: {
    q: string;
    isActive: boolean;
    limit: number;
    offset: number;
    sortBy?: "code" | "name" | "inisial" | undefined;
    sortOrder?: "asc" | "desc" | undefined;
  },
  tx?: QueryClient,
): Promise<{ rows: SupplierWithCategory[]; total: number }> {
  const client = tx ?? db;
  const conditions = [eq(suppliers.isActive, params.isActive)];

  const tokens = tokenizeSearch(params.q);
  if (tokens.length > 0) {
    const tokenCond = and(
      ...tokens.map((t) =>
        or(
          ilike(suppliers.code, `%${t}%`),
          ilike(suppliers.name, `%${t}%`),
          ilike(suppliers.inisial, `%${t}%`),
          ilike(categories.name, `%${t}%`),
        ),
      ),
    );
    if (tokenCond) conditions.push(tokenCond);
  }

  const [totalRow] = await client
    .select({ count: count() })
    .from(suppliers)
    .innerJoin(categories, eq(suppliers.categoryId, categories.id))
    .where(and(...conditions));

  const sortOrder = params.sortOrder ?? "asc";
  let primarySort;
  if (params.sortBy === "name") {
    primarySort = sortOrder === "desc" ? desc(suppliers.name) : asc(suppliers.name);
  } else if (params.sortBy === "inisial") {
    primarySort =
      sortOrder === "desc" ? sql`${suppliers.inisial} DESC NULLS LAST` : asc(suppliers.inisial);
  } else if (params.sortBy === "code") {
    primarySort = sortOrder === "desc" ? desc(suppliers.code) : asc(suppliers.code);
  } else {
    primarySort = asc(suppliers.code);
  }

  const rows = await client
    .select(supplierColumnsWithCategory)
    .from(suppliers)
    .innerJoin(categories, eq(suppliers.categoryId, categories.id))
    .where(and(...conditions))
    .orderBy(primarySort, asc(suppliers.code))
    .limit(params.limit)
    .offset(params.offset);

  return { rows, total: totalRow?.count ?? 0 };
}

export async function findSupplierById(
  id: string,
  tx?: QueryClient,
): Promise<SupplierWithCategory | undefined> {
  const client = tx ?? db;
  const [row] = await client
    .select(supplierColumnsWithCategory)
    .from(suppliers)
    .innerJoin(categories, eq(suppliers.categoryId, categories.id))
    .where(eq(suppliers.id, id))
    .limit(1);
  return row;
}

/**
 * Find active supplier by Code (exact, case-insensitive).
 */
export async function findSupplierByCode(
  code: string,
  tx?: QueryClient,
): Promise<SupplierRow | undefined> {
  const client = tx ?? db;
  const [row] = await client
    .select()
    .from(suppliers)
    .where(and(ilike(suppliers.code, code), eq(suppliers.isActive, true)))
    .limit(1);
  return row;
}

export async function findSupplierByName(
  name: string,
  tx?: QueryClient,
): Promise<SupplierRow | undefined> {
  const client = tx ?? db;
  const [row] = await client
    .select()
    .from(suppliers)
    .where(and(ilike(suppliers.name, name), eq(suppliers.isActive, true)))
    .limit(1);
  return row;
}

export async function findSupplierByInisial(
  inisial: string,
  tx?: QueryClient,
): Promise<SupplierRow | undefined> {
  const client = tx ?? db;
  const [row] = await client
    .select()
    .from(suppliers)
    .where(and(ilike(suppliers.inisial, inisial), eq(suppliers.isActive, true)))
    .limit(1);
  return row;
}

export async function getNextSupplierCode(tx?: QueryClient): Promise<string> {
  const client = tx ?? db;
  const [lastSupplier] = await client
    .select({ code: suppliers.code })
    .from(suppliers)
    .where(sql`${suppliers.code} ~ '^SUPP[0-9]{4}$'`)
    .orderBy(desc(suppliers.code))
    .limit(1);

  if (!lastSupplier || !lastSupplier.code) {
    return "SUPP0001";
  }

  const match = lastSupplier.code.match(/^SUPP(\d{4})$/i);
  const nextNum = match && match[1] ? parseInt(match[1], 10) + 1 : 1;
  return `SUPP${String(nextNum).padStart(4, "0")}`;
}

export async function insertSupplier(
  input: {
    code: string;
    name: string;
    inisial: string;
    categoryId: string;
  },
  tx: Tx,
): Promise<SupplierRow> {
  const [row] = await tx
    .insert(suppliers)
    .values({
      code: input.code,
      name: input.name,
      inisial: input.inisial,
      categoryId: input.categoryId,
      isActive: true,
    })
    .returning();

  if (!row) {
    throw new Error("Failed to insert supplier");
  }
  return row;
}

export async function updateSupplier(
  id: string,
  patch: {
    code?: string;
    name?: string;
    inisial?: string;
    categoryId?: string;
  },
  tx: Tx,
): Promise<SupplierRow> {
  const [row] = await tx
    .update(suppliers)
    .set({
      ...patch,
      updatedAt: new Date(),
    })
    .where(eq(suppliers.id, id))
    .returning();

  if (!row) {
    throw new Error("Failed to update supplier");
  }
  return row;
}

export async function deleteSupplier(
  id: string,
  tx: Tx,
  customSuffix?: string,
): Promise<SupplierRow> {
  const [current] = await tx
    .select({ code: suppliers.code, name: suppliers.name })
    .from(suppliers)
    .where(eq(suppliers.id, id))
    .limit(1);

  if (!current) {
    throw new Error("Supplier not found");
  }

  const suffix = customSuffix ?? `_d_${Date.now().toString(36)}_${id.slice(0, 4)}`;
  const updatedCode = current.code.slice(0, 20 - suffix.length) + suffix;
  const updatedName = current.name.slice(0, 255 - suffix.length) + suffix;

  const [row] = await tx
    .update(suppliers)
    .set({
      code: updatedCode,
      name: updatedName,
      isActive: false,
      updatedAt: new Date(),
    })
    .where(eq(suppliers.id, id))
    .returning();

  if (!row) {
    throw new Error("Failed to delete supplier");
  }
  return row;
}
