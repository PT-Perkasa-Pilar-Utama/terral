import { db } from "@/db/client";
import { locations } from "@/db/schema";
import type { LocationRow } from "@/db/schema";
import { eq, and, or, inArray, ilike, count, desc, asc } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import type { QueryClient, Tx } from "../master-data.repository";
import { buildScopedTokenSearch } from "@/lib/search-columns";
import type { LocationSearchColumn } from "../locations-list/locations-list.schema";
import { LOCATIONS_DEFAULT_SEARCH_COLUMNS } from "../locations-list/locations-list.schema";

export async function findLocations(params: {
  q: string;
  searchColumns?: LocationSearchColumn[] | undefined;
  isActive: boolean;
  types: ("origin" | "destination" | "bidirectional")[];
  limit: number;
  offset: number;
  sortBy?: "code" | "name" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}): Promise<{ rows: LocationRow[]; total: number }> {
  const conditions = [eq(locations.isActive, params.isActive)];
  // The Data Lokasi page searches the name only. A caller that must also find a location by
  // its code (the SPK and Uang Jalan autocompletes, BDS_-199) asks for it through `searchColumns`.
  const tokenCond = buildScopedTokenSearch(
    params.q,
    {
      code: (t) => ilike(locations.code, `%${t}%`),
      name: (t) => ilike(locations.name, `%${t}%`),
    },
    LOCATIONS_DEFAULT_SEARCH_COLUMNS,
    params.searchColumns,
  );
  if (tokenCond) conditions.push(tokenCond);
  if (params.types.length > 0) {
    conditions.push(inArray(locations.type, params.types));
  }

  const [totalRow] = await db
    .select({ count: count() })
    .from(locations)
    .where(and(...conditions));

  const sortOrder = params.sortOrder ?? "asc";
  let primarySort;
  if (params.sortBy === "name") {
    primarySort = sortOrder === "desc" ? desc(locations.name) : asc(locations.name);
  } else if (params.sortBy === "code") {
    primarySort = sortOrder === "desc" ? desc(locations.code) : asc(locations.code);
  } else {
    primarySort = asc(locations.code);
  }

  const rows = await db
    .select()
    .from(locations)
    .where(and(...conditions))
    .orderBy(primarySort, asc(locations.code))
    .limit(params.limit)
    .offset(params.offset);

  return { rows, total: totalRow?.count ?? 0 };
}

export async function findLocationById(
  id: string,
  tx?: QueryClient,
): Promise<LocationRow | undefined> {
  const client = tx ?? db;
  const [row] = await client.select().from(locations).where(eq(locations.id, id)).limit(1);
  return row;
}

export async function findLocationByCode(
  code: string,
  tx?: QueryClient,
): Promise<LocationRow | undefined> {
  const client = tx ?? db;
  const [row] = await client
    .select()
    .from(locations)
    .where(and(ilike(locations.code, code), eq(locations.isActive, true)))
    .limit(1);
  return row;
}

export async function findLocationByName(
  name: string,
  tx?: QueryClient,
): Promise<LocationRow | undefined> {
  const client = tx ?? db;
  const [row] = await client
    .select()
    .from(locations)
    .where(and(ilike(locations.name, name), eq(locations.isActive, true)))
    .limit(1);
  return row;
}

export async function insertLocation(
  input: {
    code: string;
    name: string;
    type: "origin" | "destination" | "bidirectional";
  },
  tx: Tx,
): Promise<LocationRow> {
  const [row] = await tx
    .insert(locations)
    .values({
      code: input.code,
      name: input.name,
      type: input.type,
      isActive: true,
    })
    .returning();

  if (!row) {
    throw new Error("Failed to insert location");
  }
  return row;
}

export async function updateLocation(
  id: string,
  patch: {
    code?: string;
    name?: string;
    type?: "origin" | "destination" | "bidirectional";
  },
  tx: Tx,
): Promise<LocationRow> {
  const [row] = await tx
    .update(locations)
    .set({
      ...patch,
      updatedAt: new Date(),
    })
    .where(eq(locations.id, id))
    .returning();

  if (!row) {
    throw new Error("Failed to update location");
  }
  return row;
}

export async function deleteLocation(
  id: string,
  tx: Tx,
  customSuffix?: string,
): Promise<LocationRow> {
  const [current] = await tx
    .select({ code: locations.code, name: locations.name })
    .from(locations)
    .where(eq(locations.id, id))
    .limit(1);

  if (!current) {
    throw new Error("Location not found");
  }

  const suffix = customSuffix ?? `_d_${Date.now().toString(36)}_${id.slice(0, 4)}`;
  const updatedCode = current.code.slice(0, 20 - suffix.length) + suffix;
  const updatedName = current.name.slice(0, 255 - suffix.length) + suffix;

  const [row] = await tx
    .update(locations)
    .set({
      code: updatedCode,
      name: updatedName,
      isActive: false,
      updatedAt: new Date(),
    })
    .where(eq(locations.id, id))
    .returning();

  if (!row) {
    throw new Error("Failed to delete location");
  }
  return row;
}

export async function findLocationsByCodesOrNames(
  codes: string[],
  names: string[],
  tx?: QueryClient,
): Promise<LocationRow[]> {
  if (codes.length === 0 && names.length === 0) return [];
  const client = tx ?? db;
  const conditions: SQL[] = [];
  if (codes.length > 0) {
    conditions.push(inArray(locations.code, codes));
  }
  if (names.length > 0) {
    conditions.push(inArray(locations.name, names));
  }
  return await client
    .select()
    .from(locations)
    .where(and(or(...conditions), eq(locations.isActive, true)));
}

export async function findActiveLocations(tx?: QueryClient): Promise<LocationRow[]> {
  const client = tx ?? db;
  return await client
    .select()
    .from(locations)
    .where(eq(locations.isActive, true))
    .orderBy(locations.code);
}
