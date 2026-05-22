#!/usr/bin/env bun
/**
 * Applies all pending Drizzle migrations against `DATABASE_URL`.
 * Idempotent. Safe to run on every deploy.
 *
 *   bun run db:migrate
 */
import { join } from "node:path";
import { SQL } from "bun";
import { drizzle } from "drizzle-orm/bun-sql";
import { migrate } from "drizzle-orm/bun-sql/migrator";
import { DEV_SEED_REQUIRED_TABLES, assertTablesExist } from "./db-preflight";

const databaseUrl = Bun.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const client = new SQL(databaseUrl);
const db = drizzle({ client });
const migrationsFolder = join(import.meta.dir, "migrations");

console.log(`Running migrations from ${migrationsFolder}...`);
const startedAt = Date.now();
await migrate(db, { migrationsFolder });
await assertTablesExist(client, DEV_SEED_REQUIRED_TABLES, "Database migration verification");
console.log(`Migrations complete in ${Date.now() - startedAt}ms.`);

await client.close();
