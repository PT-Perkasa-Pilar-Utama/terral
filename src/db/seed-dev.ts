#!/usr/bin/env bun
/**
 * Seed dev data. Idempotent: re-running inserts missing baseline rows.
 *
 *   bun run db:seed
 */
import { SQL } from "bun";
import { drizzle } from "drizzle-orm/bun-sql";
import { eq, inArray, sql as drizzleSql } from "drizzle-orm";
import { DEV_SEED_REQUIRED_TABLES, assertTablesExist } from "./db-preflight";
import * as schema from "./schema";
import type { VehicleSeedData } from "./seed-data";
import {
  seedCategories,
  seedCustomers,
  seedDrivers,
  seedLocationCodes,
  seedLocations,
  seedMaterials,
  seedSuppliers,
  seedTravelAllowanceRates,
  seedVehicles,
} from "./seed-data";

const databaseUrl = Bun.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const client = new SQL(databaseUrl);
await assertTablesExist(client, DEV_SEED_REQUIRED_TABLES, "Development seed");
const db = drizzle({ client, schema, casing: "snake_case" });

const adminPasswordHash = await Bun.password.hash("Admin123!", {
  algorithm: "bcrypt",
  cost: 12,
});
const fieldmanPasswordHash = await Bun.password.hash("Fieldman123!", {
  algorithm: "bcrypt",
  cost: 12,
});
const cashierPasswordHash = await Bun.password.hash("Kasir123!", {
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
    {
      name: "Kasir Satu",
      username: "Kasir1",
      passwordHash: cashierPasswordHash,
      role: "cashier",
    },
  ])
  .onConflictDoNothing({ target: schema.users.username });

console.log("Seeding categories...");
await db
  .insert(schema.categories)
  .values(seedCategories)
  .onConflictDoNothing({ target: [schema.categories.type, schema.categories.name] });

const seededGenericCategories = await db.select().from(schema.categories);
const genericCategoryMap = new Map(
  seededGenericCategories.map((c) => [`${c.type}:${c.name}`, c.id]),
);
function categoryId(type: string, name: string): string {
  const cid = genericCategoryMap.get(`${type}:${name}`);
  if (!cid) {
    throw new Error(`Category ${type}:${name} not seeded.`);
  }
  return cid;
}

console.log("Seeding suppliers...");
await db
  .insert(schema.suppliers)
  .values(
    seedSuppliers.map((s) => ({
      code: s.code,
      name: s.name,
      inisial: s.inisial,
      categoryId: categoryId("supplier", s.category),
    })),
  )
  .onConflictDoNothing({ target: schema.suppliers.code });

const categoryMap = new Map(
  seededGenericCategories.filter((c) => c.type === "vehicle").map((c) => [c.name, c.id]),
);

const seededSuppliers = await db.select().from(schema.suppliers);
const supplierMap = new Map(seededSuppliers.map((s) => [s.code, s.id]));

console.log("Seeding master data...");
await db
  .insert(schema.customers)
  .values(
    seedCustomers.map((c) => ({
      code: c.code,
      name: c.name,
      inisial: c.inisial,
      categoryId: categoryId("customer", c.category),
    })),
  )
  .onConflictDoNothing({ target: schema.customers.code });

await db
  .insert(schema.materials)
  .values(
    seedMaterials.map((m) => ({
      code: m.code,
      name: m.name,
      categoryId: categoryId("material", m.category),
      defaultUnit: m.defaultUnit,
    })),
  )
  .onConflictDoNothing({ target: schema.materials.code });

await db
  .insert(schema.locations)
  .values(seedLocations)
  .onConflictDoNothing({ target: schema.locations.code });

const vehicleInserts = seedVehicles.map((v: VehicleSeedData) => {
  const vehicleCategoryId = categoryMap.get(v.vehicleCategory);
  if (!vehicleCategoryId) {
    throw new Error(`Category ${v.vehicleCategory} not seeded.`);
  }
  const supplierId = v.supplierId ? (supplierMap.get(v.supplierId) ?? null) : null;
  return {
    plateNumber: v.plateNumber,
    vehicleType: v.vehicleType,
    vehicleCategoryId,
    capacity: v.capacity,
    length: v.length,
    width: v.width,
    height: v.height,
    volume: v.volume,
    supplierId,
  };
});

await db
  .insert(schema.vehicles)
  .values(vehicleInserts)
  .onConflictDoNothing({ target: schema.vehicles.plateNumber });

for (const driver of seedDrivers) {
  const existingDriver = await db
    .select({ id: schema.drivers.id })
    .from(schema.drivers)
    .where(eq(schema.drivers.idCardNumber, driver.idCardNumber))
    .limit(1);
  if (existingDriver.length === 0) {
    await db.insert(schema.drivers).values(driver);
  }
}

const seededLocations = await db
  .select({ id: schema.locations.id, code: schema.locations.code })
  .from(schema.locations)
  .where(inArray(schema.locations.code, seedLocationCodes));

function locationId(code: string): string {
  const location = seededLocations.find((item) => item.code === code);
  if (!location || location.id === null) {
    throw new Error(`Seed location ${code} was not inserted.`);
  }
  return location.id;
}

for (const rate of seedTravelAllowanceRates) {
  const originLocationId = locationId(rate.originCode);
  const destinationLocationId = locationId(rate.destinationCode);
  const vehicleCategoryId = categoryMap.get(rate.vehicleCategory);
  if (!vehicleCategoryId) {
    throw new Error(`Category ${rate.vehicleCategory} not seeded.`);
  }

  const existingRate = await db
    .select({ id: schema.travelAllowanceRates.id })
    .from(schema.travelAllowanceRates)
    .where(
      drizzleSql`${schema.travelAllowanceRates.originLocationId} = ${originLocationId} AND ${schema.travelAllowanceRates.destinationLocationId} = ${destinationLocationId} AND ${schema.travelAllowanceRates.vehicleCategoryId} = ${vehicleCategoryId} AND ${schema.travelAllowanceRates.isActive} = true`,
    )
    .limit(1);
  if (existingRate.length === 0) {
    await db.insert(schema.travelAllowanceRates).values({
      originLocationId,
      destinationLocationId,
      vehicleCategoryId,
      amount: rate.amount,
      currency: "IDR",
    });
  }
}

console.log("Seed complete.");
await client.close();
