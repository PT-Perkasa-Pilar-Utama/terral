import { db } from "@/db/client";
import {
  customers,
  materials,
  locations,
  vehicles,
  drivers,
  workOrders,
  travelAllowanceRates,
} from "@/db/schema";
import type { users } from "@/db/schema";
import type { CustomerRow, MaterialRow, LocationRow, TravelAllowanceRateRow } from "@/db/schema";
import { eq, and, or, ilike, count, inArray, isNull } from "drizzle-orm";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type QueryClient = typeof db | Tx;
export type NewUser = typeof users.$inferInsert;

export type VehicleSelectRow = {
  id: string | null;
  plateNumber: string;
  vehicleType: "internal" | "external";
  capacity: string | null;
  isActive: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
};

export type DriverSelectRow = {
  id: string | null;
  name: string;
  idCardNumber: string | null;
  driverLicenseNumber: string | null;
  phone: string | null;
  isActive: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
};

function assertVehicleType(type: string): "internal" | "external" {
  if (type === "external") {
    return "external";
  }
  return "internal";
}

export async function findCustomers(params: {
  q: string;
  isActive: boolean;
  limit: number;
  offset: number;
}): Promise<{ rows: CustomerRow[]; total: number }> {
  const conditions = [eq(customers.isActive, params.isActive)];
  if (params.q) {
    const orCond = or(
      ilike(customers.code, `%${params.q}%`),
      ilike(customers.name, `%${params.q}%`),
    );
    if (orCond) conditions.push(orCond);
  }

  const [totalRow] = await db
    .select({ count: count() })
    .from(customers)
    .where(and(...conditions));

  const rows = await db
    .select()
    .from(customers)
    .where(and(...conditions))
    .orderBy(customers.code)
    .limit(params.limit)
    .offset(params.offset);

  return { rows, total: totalRow?.count ?? 0 };
}

export async function findMaterials(params: {
  q: string;
  isActive: boolean;
  limit: number;
  offset: number;
}): Promise<{ rows: MaterialRow[]; total: number }> {
  const conditions = [eq(materials.isActive, params.isActive)];
  if (params.q) {
    const orCond = or(
      ilike(materials.code, `%${params.q}%`),
      ilike(materials.name, `%${params.q}%`),
    );
    if (orCond) conditions.push(orCond);
  }

  const [totalRow] = await db
    .select({ count: count() })
    .from(materials)
    .where(and(...conditions));

  const rows = await db
    .select()
    .from(materials)
    .where(and(...conditions))
    .orderBy(materials.code)
    .limit(params.limit)
    .offset(params.offset);

  return { rows, total: totalRow?.count ?? 0 };
}

export async function findLocations(params: {
  q: string;
  isActive: boolean;
  types: ("origin" | "destination" | "bidirectional")[];
  limit: number;
  offset: number;
}): Promise<{ rows: LocationRow[]; total: number }> {
  const conditions = [eq(locations.isActive, params.isActive)];
  if (params.q) {
    const orCond = or(
      ilike(locations.code, `%${params.q}%`),
      ilike(locations.name, `%${params.q}%`),
    );
    if (orCond) conditions.push(orCond);
  }
  if (params.types.length > 0) {
    conditions.push(inArray(locations.type, params.types));
  }

  const [totalRow] = await db
    .select({ count: count() })
    .from(locations)
    .where(and(...conditions));

  const rows = await db
    .select()
    .from(locations)
    .where(and(...conditions))
    .orderBy(locations.code)
    .limit(params.limit)
    .offset(params.offset);

  return { rows, total: totalRow?.count ?? 0 };
}

export async function findAvailableVehicles(params: {
  q: string;
  isActive: boolean;
  limit: number;
  offset: number;
}): Promise<{ rows: VehicleSelectRow[]; total: number }> {
  const conditions = [eq(vehicles.isActive, params.isActive)];
  if (params.q) {
    conditions.push(ilike(vehicles.plateNumber, `%${params.q}%`));
  }

  const [totalRow] = await db
    .select({ count: count() })
    .from(vehicles)
    .leftJoin(
      workOrders,
      and(eq(workOrders.vehicleId, vehicles.id), eq(workOrders.status, "ongoing")),
    )
    .where(and(...conditions, isNull(workOrders.id)));

  const rows = await db
    .select({
      id: vehicles.id,
      plateNumber: vehicles.plateNumber,
      vehicleType: vehicles.vehicleType,
      capacity: vehicles.capacity,
      isActive: vehicles.isActive,
      createdAt: vehicles.createdAt,
      updatedAt: vehicles.updatedAt,
    })
    .from(vehicles)
    .leftJoin(
      workOrders,
      and(eq(workOrders.vehicleId, vehicles.id), eq(workOrders.status, "ongoing")),
    )
    .where(and(...conditions, isNull(workOrders.id)))
    .orderBy(vehicles.plateNumber)
    .limit(params.limit)
    .offset(params.offset);

  const mappedRows = rows.map((row) => ({
    ...row,
    vehicleType: assertVehicleType(row.vehicleType),
  }));

  return { rows: mappedRows, total: totalRow?.count ?? 0 };
}

export async function findAvailableDrivers(params: {
  q: string;
  isActive: boolean;
  limit: number;
  offset: number;
}): Promise<{ rows: DriverSelectRow[]; total: number }> {
  const conditions = [eq(drivers.isActive, params.isActive)];
  if (params.q) {
    conditions.push(ilike(drivers.name, `%${params.q}%`));
  }

  const [totalRow] = await db
    .select({ count: count() })
    .from(drivers)
    .leftJoin(
      workOrders,
      and(eq(workOrders.driverId, drivers.id), eq(workOrders.status, "ongoing")),
    )
    .where(and(...conditions, isNull(workOrders.id)));

  const rows = await db
    .select({
      id: drivers.id,
      name: drivers.name,
      idCardNumber: drivers.idCardNumber,
      driverLicenseNumber: drivers.driverLicenseNumber,
      phone: drivers.phone,
      isActive: drivers.isActive,
      createdAt: drivers.createdAt,
      updatedAt: drivers.updatedAt,
    })
    .from(drivers)
    .leftJoin(
      workOrders,
      and(eq(workOrders.driverId, drivers.id), eq(workOrders.status, "ongoing")),
    )
    .where(and(...conditions, isNull(workOrders.id)))
    .orderBy(drivers.name)
    .limit(params.limit)
    .offset(params.offset);

  return { rows, total: totalRow?.count ?? 0 };
}

export async function findActiveTravelAllowanceRate(
  originLocationId: string,
  destinationLocationId: string,
  vehicleCategoryId?: string,
  tx?: Pick<typeof db, "select">,
): Promise<TravelAllowanceRateRow | undefined> {
  const client = tx ?? db;
  const conditions = [
    eq(travelAllowanceRates.originLocationId, originLocationId),
    eq(travelAllowanceRates.destinationLocationId, destinationLocationId),
    eq(travelAllowanceRates.isActive, true),
  ];

  if (vehicleCategoryId) {
    conditions.push(eq(travelAllowanceRates.vehicleCategoryId, vehicleCategoryId));
  }

  const rows = await client
    .select()
    .from(travelAllowanceRates)
    .where(and(...conditions))
    .limit(1);

  return rows[0];
}

export async function findVehicleCategoryById(
  vehicleId: string,
  tx?: Pick<typeof db, "select">,
): Promise<string | null> {
  const client = tx ?? db;
  const [vehicle] = await client
    .select({ vehicleCategoryId: vehicles.vehicleCategoryId })
    .from(vehicles)
    .where(eq(vehicles.id, vehicleId))
    .limit(1);
  return vehicle?.vehicleCategoryId ?? null;
}

export async function findVehicleCategoryByPlateNumber(
  plateNumber: string,
  tx?: Pick<typeof db, "select">,
): Promise<string | null> {
  const client = tx ?? db;
  const [vehicle] = await client
    .select({ vehicleCategoryId: vehicles.vehicleCategoryId })
    .from(vehicles)
    .where(eq(vehicles.plateNumber, plateNumber))
    .limit(1);
  return vehicle?.vehicleCategoryId ?? null;
}

export {
  findUsers,
  findUserById,
  findUserByUsername,
  insertUser,
  updateUser,
} from "./master-data-repository-impl/users.queries";
