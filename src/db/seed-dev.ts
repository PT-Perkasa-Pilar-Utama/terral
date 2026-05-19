#!/usr/bin/env bun
/**
 * Seed dev data. Idempotent: re-running inserts missing baseline rows.
 *
 *   bun run db:seed
 */
import { SQL } from "bun";
import { drizzle } from "drizzle-orm/bun-sql";
import { eq, inArray, sql as drizzleSql } from "drizzle-orm";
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

console.log("Seeding master data...");
await db
  .insert(schema.customers)
  .values([
    {
      code: "PBI",
      name: "PT Pembangunan Berkah Indonesia",
      address: "Jl. Sudirman No. 1, Jakarta",
      contact: "Bapak Budi 0812-9000-0001",
    },
    {
      code: "BDS",
      name: "PT Bangun Djaya Sentosa",
      address: "Jl. Raya Ciawi No. 88, Bogor",
      contact: "Ibu Sari 0812-9000-0002",
    },
    {
      code: "KBN",
      name: "PT Karya Beton Nusantara",
      address: "Jl. Industri No. 12, Cibinong",
      contact: "Bapak Dedi 0812-9000-0003",
    },
  ])
  .onConflictDoNothing({ target: schema.customers.code });

await db
  .insert(schema.materials)
  .values([
    { code: "SCR-B", name: "Screening Item B", defaultUnit: "ton" },
    { code: "SPLT", name: "Split", defaultUnit: "ton" },
    { code: "SIRTU", name: "Sirtu", defaultUnit: "m3" },
    { code: "PASIR", name: "Pasir", defaultUnit: "m3" },
  ])
  .onConflictDoNothing({ target: schema.materials.code });

await db
  .insert(schema.locations)
  .values([
    { code: "CIAN", name: "Cianjur", type: "bidirectional" },
    { code: "CIAW", name: "Ciawi", type: "bidirectional" },
    { code: "CBNG", name: "Cibinong", type: "destination" },
    { code: "SENT", name: "Sentul", type: "destination" },
    { code: "JONG", name: "Jonggol", type: "origin" },
    { code: "CKMP", name: "Cikampek", type: "bidirectional" },
  ])
  .onConflictDoNothing({ target: schema.locations.code });

await db
  .insert(schema.vehicles)
  .values([
    { plateNumber: "B 9898 AKK", vehicleType: "internal", capacity: "12 ton" },
    { plateNumber: "F 8123 BDS", vehicleType: "internal", capacity: "10 ton" },
    { plateNumber: "D 7456 KBN", vehicleType: "external", capacity: "8 ton" },
    { plateNumber: "B 6721 TRK", vehicleType: "external", capacity: "15 ton" },
  ])
  .onConflictDoNothing({ target: schema.vehicles.plateNumber });

const drivers = [
  {
    name: "Yusuf",
    idCardNumber: "3201011234567890",
    driverLicenseNumber: "B-0011223344",
    phone: "0812-0000-0000",
  },
  {
    name: "Asep Suraep",
    idCardNumber: "3201011234567891",
    driverLicenseNumber: "B-0011223345",
    phone: "0812-0000-0001",
  },
  {
    name: "Dedi Hidayat",
    idCardNumber: "3201011234567892",
    driverLicenseNumber: "B-0011223346",
    phone: "0812-0000-0002",
  },
  {
    name: "Wawan Setiawan",
    idCardNumber: "3201011234567893",
    driverLicenseNumber: "B-0011223347",
    phone: "0812-0000-0003",
  },
];

for (const driver of drivers) {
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
  .where(inArray(schema.locations.code, ["CIAN", "CIAW", "CBNG", "SENT", "JONG", "CKMP"]));

function locationId(code: string): string {
  const location = seededLocations.find((item) => item.code === code);
  if (!location || location.id === null) {
    throw new Error(`Seed location ${code} was not inserted.`);
  }
  return location.id;
}

const travelAllowanceRates = [
  { originCode: "CIAN", destinationCode: "CIAW", amount: "500000.00" },
  { originCode: "CIAN", destinationCode: "CBNG", amount: "650000.00" },
  { originCode: "CIAW", destinationCode: "CBNG", amount: "350000.00" },
  { originCode: "JONG", destinationCode: "SENT", amount: "450000.00" },
  { originCode: "JONG", destinationCode: "CBNG", amount: "550000.00" },
  { originCode: "CKMP", destinationCode: "SENT", amount: "700000.00" },
];

for (const rate of travelAllowanceRates) {
  const originLocationId = locationId(rate.originCode);
  const destinationLocationId = locationId(rate.destinationCode);
  const existingRate = await db
    .select({ id: schema.travelAllowanceRates.id })
    .from(schema.travelAllowanceRates)
    .where(
      drizzleSql`${schema.travelAllowanceRates.originLocationId} = ${originLocationId} AND ${schema.travelAllowanceRates.destinationLocationId} = ${destinationLocationId} AND ${schema.travelAllowanceRates.isActive} = true`,
    )
    .limit(1);
  if (existingRate.length === 0) {
    await db.insert(schema.travelAllowanceRates).values({
      originLocationId,
      destinationLocationId,
      amount: rate.amount,
      currency: "IDR",
    });
  }
}

console.log("Seed complete.");
await client.close();
