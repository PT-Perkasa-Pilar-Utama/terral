#!/usr/bin/env bun
/**
 * Seed minimal dev data. Idempotent: re-running upserts the same rows.
 * Real master-data import is a separate flow (scripts/import-master-data.ts).
 *
 *   bun run db:seed
 */
import { drizzle } from "drizzle-orm/bun-sql";
import { SQL } from "bun";
import { sql as drizzleSql } from "drizzle-orm";
import * as schema from "./schema";

const databaseUrl = Bun.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const client = new SQL(databaseUrl);
const db = drizzle({ client, schema, casing: "snake_case" });

const adminPasswordHash = await Bun.password.hash("Admin123!", {
  algorithm: "bcrypt",
  cost: 12,
});
const fieldmanPasswordHash = await Bun.password.hash("Fieldman123!", {
  algorithm: "bcrypt",
  cost: 12,
});

console.log("Seeding users...");
await db
  .insert(schema.users)
  .values([
    {
      name: "Super Admin 1",
      username: "Admin1",
      passwordHash: adminPasswordHash,
      role: "super_admin",
    },
    {
      name: "Fieldman Satu",
      username: "Fieldman1",
      passwordHash: fieldmanPasswordHash,
      role: "fieldman_1",
    },
    {
      name: "Fieldman Dua",
      username: "Fieldman2",
      passwordHash: fieldmanPasswordHash,
      role: "fieldman_2",
    },
  ])
  .onConflictDoNothing({ target: schema.users.username });

console.log("Seeding master data (smoke set)...");
await db
  .insert(schema.locations)
  .values([
    { code: "CIAN", name: "Cianjur", type: "bidirectional" },
    { code: "CIAW", name: "Ciawi", type: "bidirectional" },
    { code: "CBNG", name: "Cibinong", type: "destination" },
  ])
  .onConflictDoNothing({ target: schema.locations.code });

await db
  .insert(schema.customers)
  .values([{ code: "PBI", name: "PT Pembangunan Berkah Indonesia" }])
  .onConflictDoNothing({ target: schema.customers.code });

await db
  .insert(schema.materials)
  .values([{ code: "SCR-B", name: "Screening Item B", defaultUnit: "ton" }])
  .onConflictDoNothing({ target: schema.materials.code });

await db
  .insert(schema.vehicles)
  .values([{ plateNumber: "B 9898 AKK", vehicleType: "internal", capacity: "12 ton" }])
  .onConflictDoNothing({ target: schema.vehicles.plateNumber });

// Drivers have no unique business key; check by name.
const existingDriver = await db
  .select({ id: schema.drivers.id })
  .from(schema.drivers)
  .where(drizzleSql`${schema.drivers.name} = ${"Yusuf"}`)
  .limit(1);
if (existingDriver.length === 0) {
  await db.insert(schema.drivers).values({
    name: "Yusuf",
    idCardNumber: "3201011234567890",
    driverLicenseNumber: "B-0011223344",
    phone: "0812-0000-0000",
  });
}

console.log("Seed complete.");
await client.close();
