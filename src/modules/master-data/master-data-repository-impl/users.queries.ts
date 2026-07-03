import { db } from "@/db/client";
import { users } from "@/db/schema";
import type { UserRow } from "@/db/schema";
import { eq, and, or, ilike, count, sql } from "drizzle-orm";
import type { QueryClient, Tx, NewUser } from "../master-data.repository";

export async function findUsers(params: {
  q: string;
  isActive: boolean;
  limit: number;
  offset: number;
}): Promise<{ rows: UserRow[]; total: number }> {
  const conditions = [eq(users.isActive, params.isActive)];
  if (params.q) {
    const normalizedQ = params.q.replace(/[\s-_]+/g, "").toLowerCase();
    const orCond = or(
      ilike(users.name, `%${params.q}%`),
      ilike(users.username, `%${params.q}%`),
      ilike(sql`replace(replace(${users.role}, '_', ''), ' ', '')`, `%${normalizedQ}%`),
    );
    if (orCond) conditions.push(orCond);
  }

  const [totalRow] = await db
    .select({ count: count() })
    .from(users)
    .where(and(...conditions));

  const rows = await db
    .select()
    .from(users)
    .where(and(...conditions))
    .orderBy(users.username)
    .limit(params.limit)
    .offset(params.offset);

  return { rows, total: totalRow?.count ?? 0 };
}

export async function findUserById(id: string, tx?: QueryClient): Promise<UserRow | undefined> {
  const client = tx ?? db;
  const rows = await client.select().from(users).where(eq(users.id, id)).limit(1);
  return rows[0];
}

export async function findUserByUsername(
  username: string,
  tx?: QueryClient,
): Promise<UserRow | undefined> {
  const client = tx ?? db;
  const rows = await client
    .select()
    .from(users)
    .where(and(eq(sql`lower(${users.username})`, username.toLowerCase()), eq(users.isActive, true)))
    .limit(1);
  return rows[0];
}

export async function insertUser(userInput: NewUser, tx?: Tx): Promise<UserRow> {
  const client = tx ?? db;
  const [row] = await client.insert(users).values(userInput).returning();
  if (!row) {
    throw new Error("Failed to insert user");
  }
  return row;
}

export async function updateUser(id: string, patch: Partial<UserRow>, tx?: Tx): Promise<UserRow> {
  const client = tx ?? db;
  const [row] = await client
    .update(users)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(users.id, id))
    .returning();
  if (!row) {
    throw new Error("Failed to update user");
  }
  return row;
}
