import { db } from "@/db/client";
import { drivers, workOrders } from "@/db/schema";
import type { DriverRow } from "@/db/schema";
import { eq, and, ilike, count, getTableColumns, isNull, desc, asc } from "drizzle-orm";
import type { QueryClient, Tx } from "../master-data.repository";
import { buildScopedTokenSearch } from "@/lib/search-columns";
import type { DriverSearchColumn } from "../drivers-list/drivers-list.schema";
import { DRIVERS_DEFAULT_SEARCH_COLUMNS } from "../drivers-list/drivers-list.schema";

export async function findDrivers(
  params: {
    q: string;
    searchColumns?: DriverSearchColumn[] | undefined;
    isActive: boolean;
    limit: number;
    offset: number;
    excludeOngoing?: boolean;
    sortBy?: "code" | "name" | undefined;
    sortOrder?: "asc" | "desc" | undefined;
  },
  tx?: QueryClient,
): Promise<{ rows: DriverRow[]; total: number }> {
  const client = tx ?? db;
  const conditions = [eq(drivers.isActive, params.isActive)];

  // The Data Sopir page searches the name only. A caller that must also find a driver by its
  // code (the SPK autocompletes, BDS_-199) asks for it through `searchColumns`.
  const tokenCond = buildScopedTokenSearch(
    params.q,
    {
      code: (t) => ilike(drivers.code, `%${t}%`),
      name: (t) => ilike(drivers.name, `%${t}%`),
    },
    DRIVERS_DEFAULT_SEARCH_COLUMNS,
    params.searchColumns,
  );
  if (tokenCond) conditions.push(tokenCond);

  const sortOrder = params.sortOrder ?? "asc";
  let primarySort;
  if (params.sortBy === "name") {
    primarySort = sortOrder === "desc" ? desc(drivers.name) : asc(drivers.name);
  } else if (params.sortBy === "code") {
    primarySort = sortOrder === "desc" ? desc(drivers.code) : asc(drivers.code);
  } else {
    primarySort = asc(drivers.code);
  }

  if (params.excludeOngoing) {
    const [totalRow] = await client
      .select({ count: count() })
      .from(drivers)
      .leftJoin(
        workOrders,
        and(eq(workOrders.driverId, drivers.id), eq(workOrders.status, "ongoing")),
      )
      .where(and(...conditions, isNull(workOrders.id)));

    const rows = await client
      .select({ ...getTableColumns(drivers) })
      .from(drivers)
      .leftJoin(
        workOrders,
        and(eq(workOrders.driverId, drivers.id), eq(workOrders.status, "ongoing")),
      )
      .where(and(...conditions, isNull(workOrders.id)))
      .orderBy(primarySort, asc(drivers.code))
      .limit(params.limit)
      .offset(params.offset);

    return { rows, total: totalRow?.count ?? 0 };
  } else {
    const [totalRow] = await client
      .select({ count: count() })
      .from(drivers)
      .where(and(...conditions));

    const rows = await client
      .select()
      .from(drivers)
      .where(and(...conditions))
      .orderBy(primarySort, asc(drivers.code))
      .limit(params.limit)
      .offset(params.offset);

    return { rows, total: totalRow?.count ?? 0 };
  }
}

export async function findDriverById(id: string, tx?: QueryClient): Promise<DriverRow | undefined> {
  const client = tx ?? db;
  const [row] = await client.select().from(drivers).where(eq(drivers.id, id)).limit(1);
  return row;
}

export async function findDriverByCode(
  code: string,
  tx?: QueryClient,
): Promise<DriverRow | undefined> {
  const client = tx ?? db;
  const [row] = await client
    .select()
    .from(drivers)
    .where(and(eq(drivers.code, code), eq(drivers.isActive, true)))
    .limit(1);
  return row;
}

export async function findDriverByName(
  name: string,
  tx?: QueryClient,
): Promise<DriverRow | undefined> {
  const client = tx ?? db;
  const [row] = await client
    .select()
    .from(drivers)
    .where(and(ilike(drivers.name, name), eq(drivers.isActive, true)))
    .limit(1);
  return row;
}

export async function insertDriver(
  input: {
    code: string;
    name: string;
    idCardNumber?: string | null;
    driverLicenseNumber?: string | null;
    phone?: string | null;
  },
  tx: Tx,
): Promise<DriverRow> {
  const [row] = await tx
    .insert(drivers)
    .values({
      code: input.code,
      name: input.name,
      idCardNumber: input.idCardNumber || null,
      driverLicenseNumber: input.driverLicenseNumber || null,
      phone: input.phone || null,
      isActive: true,
    })
    .returning();

  if (!row) {
    throw new Error("Failed to insert driver");
  }
  return row;
}

export async function updateDriver(
  id: string,
  patch: {
    code?: string;
    name?: string;
    idCardNumber?: string | null;
    driverLicenseNumber?: string | null;
    phone?: string | null;
  },
  tx: Tx,
): Promise<DriverRow> {
  const [row] = await tx
    .update(drivers)
    .set({
      ...patch,
      updatedAt: new Date(),
    })
    .where(eq(drivers.id, id))
    .returning();

  if (!row) {
    throw new Error("Failed to update driver");
  }
  return row;
}

export async function deleteDriver(id: string, tx: Tx, customSuffix?: string): Promise<DriverRow> {
  const [current] = await tx
    .select({ code: drivers.code, name: drivers.name })
    .from(drivers)
    .where(eq(drivers.id, id))
    .limit(1);

  const suffix = customSuffix ?? `_d_${Date.now().toString(36)}_${id.slice(0, 4)}`;
  const updatedCode = current
    ? current.code.slice(0, 20 - suffix.length) + suffix
    : `del_${id.slice(0, 10)}`;
  const updatedName = current
    ? current.name.slice(0, 255 - suffix.length) + suffix
    : `del_${id.slice(0, 10)}`;

  const [row] = await tx
    .update(drivers)
    .set({
      code: updatedCode,
      name: updatedName,
      isActive: false,
      updatedAt: new Date(),
    })
    .where(eq(drivers.id, id))
    .returning();

  if (!row) {
    throw new Error("Failed to delete driver");
  }
  return row;
}
