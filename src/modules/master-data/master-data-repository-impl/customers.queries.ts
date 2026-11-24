import { db } from "@/db/client";
import { customers, categories } from "@/db/schema";
import type { CustomerRow } from "@/db/schema";
import { eq, and, or, ilike, count, desc, asc, getTableColumns, sql } from "drizzle-orm";
import { tokenizeSearch } from "@/lib/utils";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type QueryClient = typeof db | Tx;

// Read rows expose the category *name* (joined from categories) so HTTP
// responses keep returning `category` while the table stores category_id.
export type CustomerWithCategory = CustomerRow & { category: string };
const customerColumnsWithCategory = { ...getTableColumns(customers), category: categories.name };

/**
 * Find customers matching query and active status filters, paginated.
 */
export async function findCustomers(
  params: {
    q: string;
    isActive: boolean;
    limit: number;
    offset: number;
    sortBy?: "code" | "name" | "inisial" | undefined;
    sortOrder?: "asc" | "desc" | undefined;
  },
  tx?: QueryClient,
): Promise<{ rows: CustomerWithCategory[]; total: number }> {
  const client = tx ?? db;
  const conditions = [eq(customers.isActive, params.isActive)];

  const tokens = tokenizeSearch(params.q);
  if (tokens.length > 0) {
    const tokenCond = and(
      ...tokens.map((t) =>
        or(
          ilike(customers.code, `%${t}%`),
          ilike(customers.name, `%${t}%`),
          ilike(customers.inisial, `%${t}%`),
          ilike(categories.name, `%${t}%`),
        ),
      ),
    );
    if (tokenCond) conditions.push(tokenCond);
  }

  const [totalRow] = await client
    .select({ count: count() })
    .from(customers)
    .innerJoin(categories, eq(customers.categoryId, categories.id))
    .where(and(...conditions));

  const sortOrder = params.sortOrder ?? "asc";
  let primarySort;
  if (params.sortBy === "name") {
    primarySort = sortOrder === "desc" ? desc(customers.name) : asc(customers.name);
  } else if (params.sortBy === "inisial") {
    primarySort =
      sortOrder === "desc" ? sql`${customers.inisial} DESC NULLS LAST` : asc(customers.inisial);
  } else if (params.sortBy === "code") {
    primarySort = sortOrder === "desc" ? desc(customers.code) : asc(customers.code);
  } else {
    primarySort = asc(customers.code);
  }

  const rows = await client
    .select(customerColumnsWithCategory)
    .from(customers)
    .innerJoin(categories, eq(customers.categoryId, categories.id))
    .where(and(...conditions))
    .orderBy(primarySort, asc(customers.code))
    .limit(params.limit)
    .offset(params.offset);

  return { rows, total: totalRow?.count ?? 0 };
}

/**
 * Find customer by ID.
 */
export async function findCustomerById(
  id: string,
  tx?: QueryClient,
): Promise<CustomerWithCategory | undefined> {
  const client = tx ?? db;
  const [row] = await client
    .select(customerColumnsWithCategory)
    .from(customers)
    .innerJoin(categories, eq(customers.categoryId, categories.id))
    .where(eq(customers.id, id))
    .limit(1);
  return row;
}

/**
 * Find active customer by Code (exact, case-insensitive).
 */
export async function findCustomerByCode(
  code: string,
  tx?: QueryClient,
): Promise<CustomerRow | undefined> {
  const client = tx ?? db;
  const [row] = await client
    .select()
    .from(customers)
    .where(and(ilike(customers.code, code), eq(customers.isActive, true)))
    .limit(1);
  return row;
}

/**
 * Find customer by Name (exact, case-insensitive).
 */
export async function findCustomerByName(
  name: string,
  tx?: QueryClient,
): Promise<CustomerRow | undefined> {
  const client = tx ?? db;
  const [row] = await client
    .select()
    .from(customers)
    .where(and(ilike(customers.name, name), eq(customers.isActive, true)))
    .limit(1);
  return row;
}

/**
 * Find customer by Initial (exact, case-insensitive).
 */
export async function findCustomerByInisial(
  inisial: string,
  tx?: QueryClient,
): Promise<CustomerRow | undefined> {
  const client = tx ?? db;
  const [row] = await client
    .select()
    .from(customers)
    .where(and(ilike(customers.inisial, inisial), eq(customers.isActive, true)))
    .limit(1);
  return row;
}

/**
 * Find active customers.
 */
export async function findActiveCustomers(tx?: QueryClient): Promise<CustomerWithCategory[]> {
  const client = tx ?? db;
  return await client
    .select(customerColumnsWithCategory)
    .from(customers)
    .innerJoin(categories, eq(customers.categoryId, categories.id))
    .where(eq(customers.isActive, true))
    .orderBy(customers.code);
}

/**
 * Find customers by exact names (case-insensitive).
 */
export async function findCustomersByNames(
  names: string[],
  tx?: QueryClient,
): Promise<CustomerRow[]> {
  if (names.length === 0) return [];
  const client = tx ?? db;
  const conditions = names.map((n) => ilike(customers.name, n));
  return await client
    .select()
    .from(customers)
    .where(and(or(...conditions), eq(customers.isActive, true)));
}

/**
 * Get next code matching CUSTXXXX.
 */
export async function getNextCustomerCode(tx?: QueryClient): Promise<string> {
  const client = tx ?? db;
  const [lastCustomer] = await client
    .select({ code: customers.code })
    .from(customers)
    .where(sql`${customers.code} ~ '^CUST[0-9]{4}$'`)
    .orderBy(desc(customers.code))
    .limit(1);

  if (!lastCustomer || !lastCustomer.code) {
    return "CUST0001";
  }

  const match = lastCustomer.code.match(/^CUST(\d{4})$/i);
  const nextNum = match && match[1] ? parseInt(match[1], 10) + 1 : 1;
  return `CUST${String(nextNum).padStart(4, "0")}`;
}

/**
 * Insert a new customer inside transaction.
 */
export async function insertCustomer(
  input: {
    code: string;
    name: string;
    inisial: string;
    categoryId: string;
  },
  tx: Tx,
): Promise<CustomerRow> {
  const [row] = await tx
    .insert(customers)
    .values({
      code: input.code,
      name: input.name,
      inisial: input.inisial,
      categoryId: input.categoryId,
      isActive: true,
    })
    .returning();

  if (!row) {
    throw new Error("Failed to insert customer");
  }
  return row;
}

/**
 * Update a customer inside transaction.
 */
export async function updateCustomer(
  id: string,
  patch: {
    code?: string;
    name?: string;
    inisial?: string;
    categoryId?: string;
  },
  tx: Tx,
): Promise<CustomerRow> {
  const [row] = await tx
    .update(customers)
    .set({
      ...patch,
      updatedAt: new Date(),
    })
    .where(eq(customers.id, id))
    .returning();

  if (!row) {
    throw new Error("Failed to update customer");
  }
  return row;
}

export async function deleteCustomer(
  id: string,
  tx: Tx,
  customSuffix?: string,
): Promise<CustomerRow> {
  const [current] = await tx
    .select({ code: customers.code })
    .from(customers)
    .where(eq(customers.id, id))
    .limit(1);

  const suffix = customSuffix ?? `_d_${Date.now().toString(36)}_${id.slice(0, 4)}`;
  const updatedCode = current
    ? current.code.slice(0, 20 - suffix.length) + suffix
    : `del_${id.slice(0, 10)}`;

  const [row] = await tx
    .update(customers)
    .set({
      code: updatedCode,
      isActive: false,
      updatedAt: new Date(),
    })
    .where(eq(customers.id, id))
    .returning();

  if (!row) {
    throw new Error("Failed to delete customer");
  }
  return row;
}
