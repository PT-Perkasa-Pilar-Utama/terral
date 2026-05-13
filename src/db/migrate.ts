#!/usr/bin/env bun
/**
 * Applies all pending Drizzle migrations against `DATABASE_URL`.
 * Idempotent. Safe to run on every deploy.
 *
 *   bun run db:migrate
 */
import { drizzle } from "drizzle-orm/bun-sql";
import { migrate } from "drizzle-orm/bun-sql/migrator";
import { SQL } from "bun";

const databaseUrl = Bun.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const client = new SQL(databaseUrl);
const db = drizzle({ client });

console.log("Running migrations...");
const startedAt = Date.now();
await migrate(db, { migrationsFolder: "./src/db/migrations" });
console.log(`Migrations complete in ${Date.now() - startedAt}ms.`);

await client.close();
