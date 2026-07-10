import { db } from "@/db/client";
import { locations } from "@/db/schema";
import type { LocationRow } from "@/db/schema";
import { eq, and, or, inArray, ilike } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import type { QueryClient, Tx } from "../master-data.repository";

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

export async function deleteLocation(id: string, tx: Tx): Promise<LocationRow> {
  const [current] = await tx
    .select({ code: locations.code, name: locations.name })
    .from(locations)
    .where(eq(locations.id, id))
    .limit(1);

  if (!current) {
    throw new Error("Location not found");
  }

  const suffix = `_d_${Date.now().toString(36)}`;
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
