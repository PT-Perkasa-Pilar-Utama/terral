import { eq, and } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import type { UserRow } from "@/db/schema";

export const authRepository = {
  async findActiveUserByUsername(username: string): Promise<UserRow | undefined> {
    const rows = await db
      .select()
      .from(users)
      .where(and(eq(users.username, username), eq(users.isActive, true)))
      .limit(1);
    return rows[0];
  },

  async findActiveUserById(id: string): Promise<UserRow | undefined> {
    const rows = await db
      .select()
      .from(users)
      .where(and(eq(users.id, id), eq(users.isActive, true)))
      .limit(1);
    return rows[0];
  },
};
