import { db } from "@/db/client";
import { suppliers, customers, drivers, locations, materials, categories } from "@/db/schema";
import { inArray } from "drizzle-orm";
import type { QueryClient } from "./types";

// The filter dimensions whose selected ids need a display name in the export header.
export type EntityNameKind =
  | "supplier"
  | "customer"
  | "driver"
  | "origin"
  | "destination"
  | "vehicle_category"
  | "material";

export type EntityName = { id: string; name: string };

async function selectNameRows(
  kind: EntityNameKind,
  ids: string[],
  client: QueryClient,
): Promise<Array<{ id: string | null; name: string }>> {
  switch (kind) {
    case "supplier":
      return await client
        .select({ id: suppliers.id, name: suppliers.name })
        .from(suppliers)
        .where(inArray(suppliers.id, ids));
    case "customer":
      return await client
        .select({ id: customers.id, name: customers.name })
        .from(customers)
        .where(inArray(customers.id, ids));
    case "driver":
      return await client
        .select({ id: drivers.id, name: drivers.name })
        .from(drivers)
        .where(inArray(drivers.id, ids));
    case "origin":
    case "destination":
      return await client
        .select({ id: locations.id, name: locations.name })
        .from(locations)
        .where(inArray(locations.id, ids));
    case "vehicle_category":
      return await client
        .select({ id: categories.id, name: categories.name })
        .from(categories)
        .where(inArray(categories.id, ids));
    case "material":
      return await client
        .select({ id: materials.id, name: materials.name })
        .from(materials)
        .where(inArray(materials.id, ids));
  }
}

export async function findEntityNamesByIds(
  kind: EntityNameKind,
  ids: string[],
  client: QueryClient = db,
): Promise<EntityName[]> {
  if (ids.length === 0) {
    return [];
  }
  const rows = await selectNameRows(kind, ids, client);
  return rows.filter((row): row is EntityName => row.id !== null);
}
