import { db } from "@/db/client";
import { vehicles, categories, suppliers, workOrders } from "@/db/schema";
import type { VehicleRow } from "@/db/schema";
import { eq, and, ilike, count, getTableColumns, isNull, sql, desc, asc } from "drizzle-orm";
import type { QueryClient, Tx } from "../master-data.repository";
import { buildScopedTokenSearch } from "@/lib/search-columns";
import type { VehicleSearchColumn } from "../vehicles-list/vehicles-list.schema";
import { VEHICLES_SEARCH_COLUMNS } from "../vehicles-list/vehicles-list.schema";

export type VehicleWithRelations = VehicleRow & {
  category: string;
  supplierName: string | null;
};

const vehicleColumnsWithRelations = {
  ...getTableColumns(vehicles),
  category: categories.name,
  supplierName: suppliers.name,
};

export async function findVehicles(
  params: {
    q: string;
    searchColumns?: VehicleSearchColumn[] | undefined;
    isActive: boolean;
    limit: number;
    offset: number;
    excludeOngoing?: boolean;
    vehicleType?: "internal" | "external" | undefined;
    sortBy?: "plate_number" | "volume" | undefined;
    sortOrder?: "asc" | "desc" | undefined;
  },
  tx?: QueryClient,
): Promise<{ rows: VehicleWithRelations[]; total: number }> {
  const client = tx ?? db;
  const conditions = [eq(vehicles.isActive, params.isActive)];

  if (params.vehicleType) {
    conditions.push(eq(vehicles.vehicleType, params.vehicleType));
  }

  const tokenCond = buildScopedTokenSearch(
    params.q,
    {
      plate_number: (t) => ilike(sql`replace(${vehicles.plateNumber}, ' ', '')`, `%${t}%`),
      category: (t) => ilike(categories.name, `%${t}%`),
      supplier: (t) => ilike(suppliers.name, `%${t}%`),
      volume: (t) => ilike(sql`${vehicles.volume}::text`, `%${t}%`),
      length: (t) => ilike(sql`${vehicles.length}::text`, `%${t}%`),
      width: (t) => ilike(sql`${vehicles.width}::text`, `%${t}%`),
      height: (t) => ilike(sql`${vehicles.height}::text`, `%${t}%`),
      vehicle_type: (t) => ilike(vehicles.vehicleType, `%${t}%`),
    },
    VEHICLES_SEARCH_COLUMNS,
    params.searchColumns,
  );
  if (tokenCond) conditions.push(tokenCond);

  const sortOrder = params.sortOrder ?? "asc";
  let primarySort;
  if (params.sortBy === "plate_number") {
    primarySort = sortOrder === "desc" ? desc(vehicles.plateNumber) : asc(vehicles.plateNumber);
  } else if (params.sortBy === "volume") {
    primarySort =
      sortOrder === "desc" ? sql`${vehicles.volume} DESC NULLS LAST` : asc(vehicles.volume);
  } else {
    primarySort = asc(vehicles.plateNumber);
  }

  if (params.excludeOngoing) {
    const [totalRow] = await client
      .select({ count: count() })
      .from(vehicles)
      .innerJoin(categories, eq(vehicles.vehicleCategoryId, categories.id))
      .leftJoin(suppliers, eq(vehicles.supplierId, suppliers.id))
      .leftJoin(
        workOrders,
        and(eq(workOrders.vehicleId, vehicles.id), eq(workOrders.status, "ongoing")),
      )
      .where(and(...conditions, isNull(workOrders.id)));

    const rows = await client
      .select(vehicleColumnsWithRelations)
      .from(vehicles)
      .innerJoin(categories, eq(vehicles.vehicleCategoryId, categories.id))
      .leftJoin(suppliers, eq(vehicles.supplierId, suppliers.id))
      .leftJoin(
        workOrders,
        and(eq(workOrders.vehicleId, vehicles.id), eq(workOrders.status, "ongoing")),
      )
      .where(and(...conditions, isNull(workOrders.id)))
      .orderBy(primarySort, asc(vehicles.plateNumber))
      .limit(params.limit)
      .offset(params.offset);

    return { rows: rows as VehicleWithRelations[], total: totalRow?.count ?? 0 };
  } else {
    const [totalRow] = await client
      .select({ count: count() })
      .from(vehicles)
      .innerJoin(categories, eq(vehicles.vehicleCategoryId, categories.id))
      .leftJoin(suppliers, eq(vehicles.supplierId, suppliers.id))
      .where(and(...conditions));

    const rows = await client
      .select(vehicleColumnsWithRelations)
      .from(vehicles)
      .innerJoin(categories, eq(vehicles.vehicleCategoryId, categories.id))
      .leftJoin(suppliers, eq(vehicles.supplierId, suppliers.id))
      .where(and(...conditions))
      .orderBy(primarySort, asc(vehicles.plateNumber))
      .limit(params.limit)
      .offset(params.offset);

    return { rows: rows as VehicleWithRelations[], total: totalRow?.count ?? 0 };
  }
}

export async function findVehicleById(
  id: string,
  tx?: QueryClient,
): Promise<VehicleWithRelations | undefined> {
  const client = tx ?? db;
  const [row] = await client
    .select(vehicleColumnsWithRelations)
    .from(vehicles)
    .innerJoin(categories, eq(vehicles.vehicleCategoryId, categories.id))
    .leftJoin(suppliers, eq(vehicles.supplierId, suppliers.id))
    .where(eq(vehicles.id, id))
    .limit(1);
  return row as VehicleWithRelations | undefined;
}

export async function findVehicleByPlate(
  plateNumber: string,
  tx?: QueryClient,
): Promise<VehicleRow | undefined> {
  const client = tx ?? db;
  const [row] = await client
    .select()
    .from(vehicles)
    .where(and(ilike(vehicles.plateNumber, plateNumber), eq(vehicles.isActive, true)))
    .limit(1);
  return row;
}

export async function findVehicleByPlateIncludingInactive(
  plateNumber: string,
  tx?: QueryClient,
): Promise<VehicleRow | undefined> {
  const client = tx ?? db;
  const [row] = await client
    .select()
    .from(vehicles)
    .where(ilike(vehicles.plateNumber, plateNumber))
    .limit(1);
  return row;
}

export async function insertVehicle(
  input: {
    plateNumber: string;
    vehicleType: "internal" | "external";
    vehicleCategoryId: string;
    length: number | null;
    width: number | null;
    height: number | null;
    volume: string | null;
    supplierId: string | null;
    capacity: string | null;
  },
  tx: Tx,
): Promise<VehicleRow> {
  const [row] = await tx
    .insert(vehicles)
    .values({
      plateNumber: input.plateNumber,
      vehicleType: input.vehicleType,
      vehicleCategoryId: input.vehicleCategoryId,
      length: input.length,
      width: input.width,
      height: input.height,
      volume: input.volume,
      supplierId: input.supplierId,
      capacity: input.capacity,
      isActive: true,
    })
    .returning();

  if (!row) {
    throw new Error("Failed to insert vehicle");
  }
  return row;
}

export async function updateVehicle(
  id: string,
  patch: {
    plateNumber?: string;
    vehicleType?: "internal" | "external";
    vehicleCategoryId?: string;
    length?: number | null;
    width?: number | null;
    height?: number | null;
    volume?: string | null;
    supplierId?: string | null;
    capacity?: string | null;
  },
  tx: Tx,
): Promise<VehicleRow> {
  const [row] = await tx
    .update(vehicles)
    .set({
      ...patch,
      updatedAt: new Date(),
    })
    .where(eq(vehicles.id, id))
    .returning();

  if (!row) {
    throw new Error("Failed to update vehicle");
  }
  return row;
}

export async function deleteVehicle(
  id: string,
  tx: Tx,
  customSuffix?: string,
): Promise<VehicleRow> {
  const [current] = await tx
    .select({ plateNumber: vehicles.plateNumber })
    .from(vehicles)
    .where(eq(vehicles.id, id))
    .limit(1);

  const suffix = customSuffix ?? `_d_${Date.now().toString(36)}_${id.slice(0, 4)}`;
  const updatedPlate = current
    ? current.plateNumber.slice(0, 20 - suffix.length) + suffix
    : `del_${id.slice(0, 10)}`;

  const [row] = await tx
    .update(vehicles)
    .set({
      plateNumber: updatedPlate,
      isActive: false,
      updatedAt: new Date(),
    })
    .where(eq(vehicles.id, id))
    .returning();

  if (!row) {
    throw new Error("Failed to delete vehicle");
  }
  return row;
}
