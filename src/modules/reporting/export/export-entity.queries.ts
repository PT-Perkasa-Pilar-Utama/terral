import { suppliers, customers, drivers, locations, materials, categories } from "@/db/schema";
import { inArray } from "drizzle-orm";
import { stripDeletedSuffix } from "@/lib/utils";
import type { FilterEntityKey } from "./export.constants";
import type { QueryClient } from "../reporting-repository-impl/types";

/**
 * Resolves an array of UUIDs to their human-readable display names,
 * stripping soft-delete suffix if present.
 */
export async function resolveFilterEntityNames(
  entityType: FilterEntityKey,
  ids: string[] | undefined,
  client: QueryClient,
): Promise<string[]> {
  if (!ids || ids.length === 0) {
    return [];
  }

  let rows: Array<{ id: string | null; name: string }> = [];

  switch (entityType) {
    case "supplier":
      rows = await client
        .select({ id: suppliers.id, name: suppliers.name })
        .from(suppliers)
        .where(inArray(suppliers.id, ids));
      break;
    case "customer":
      rows = await client
        .select({ id: customers.id, name: customers.name })
        .from(customers)
        .where(inArray(customers.id, ids));
      break;
    case "driver":
      rows = await client
        .select({ id: drivers.id, name: drivers.name })
        .from(drivers)
        .where(inArray(drivers.id, ids));
      break;
    case "origin":
    case "destination":
      rows = await client
        .select({ id: locations.id, name: locations.name })
        .from(locations)
        .where(inArray(locations.id, ids));
      break;
    case "vehicle_category":
      rows = await client
        .select({ id: categories.id, name: categories.name })
        .from(categories)
        .where(inArray(categories.id, ids));
      break;
    case "material":
      rows = await client
        .select({ id: materials.id, name: materials.name })
        .from(materials)
        .where(inArray(materials.id, ids));
      break;
  }

  const nameMap = new Map(
    rows
      .filter((r): r is { id: string; name: string } => r.id !== null)
      .map((r) => [r.id, stripDeletedSuffix(r.name) || "-"]),
  );
  return ids.map((id) => nameMap.get(id) ?? id);
}
