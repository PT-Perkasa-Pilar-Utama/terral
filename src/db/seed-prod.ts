#!/usr/bin/env bun
/**
 * Production seed. Creates the three baseline accounts only — no sample
 * master data. Safe to re-run (upsert by username).
 *
 *   bun run db:seed:prod
 */
import { drizzle } from "drizzle-orm/bun-sql";
import { SQL } from "bun";
import { PROD_SEED_REQUIRED_TABLES, assertTablesExist } from "./db-preflight";
import * as schema from "./schema";
import { seedCategories } from "./seed-data";

const databaseUrl = Bun.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const adminPassword = Bun.env.SEED_ADMIN_PASSWORD ?? "Admin123!";
const fieldmanPassword = Bun.env.SEED_FIELDMAN_PASSWORD ?? "Fieldman123!";
const cashierPassword = Bun.env.SEED_CASHIER_PASSWORD ?? "Kasir123!";

const client = new SQL(databaseUrl);
await assertTablesExist(client, PROD_SEED_REQUIRED_TABLES, "Production seed");
const db = drizzle({ client, schema, casing: "snake_case" });

const adminHash = await Bun.password.hash(adminPassword, {
  algorithm: "bcrypt",
  cost: 12,
});
const fieldmanHash = await Bun.password.hash(fieldmanPassword, {
  algorithm: "bcrypt",
  cost: 12,
});
const cashierHash = await Bun.password.hash(cashierPassword, {
  algorithm: "bcrypt",
  cost: 12,
});

console.log("Seeding production baseline accounts...");
await db
  .insert(schema.users)
  .values([
    {
      name: "Super Admin 1",
      username: "Admin1",
      passwordHash: adminHash,
      role: "super_admin",
    },
    {
      name: "Fieldman Satu",
      username: "Fieldman1",
      passwordHash: fieldmanHash,
      role: "fieldman_1",
    },
    {
      name: "Fieldman Dua",
      username: "Fieldman2",
      passwordHash: fieldmanHash,
      role: "fieldman_2",
    },
    {
      name: "Kasir Satu",
      username: "Kasir1",
      passwordHash: cashierHash,
      role: "cashier",
    },
  ])
  .onConflictDoNothing({ target: schema.users.username });

console.log("Seeding categories...");
await db
  .insert(schema.categories)
  .values(seedCategories)
  .onConflictDoNothing({ target: [schema.categories.type, schema.categories.name] });

console.log("Prod seed complete.");
await client.close();
