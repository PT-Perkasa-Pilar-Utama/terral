import { eq, inArray } from "drizzle-orm";
import { categories, customers, drivers, locations, materials, suppliers, users } from "../schema";
import type { SeedTx } from "./db-types";
import type { WorkOrderSpec } from "./types";

export type IdMap = Map<string, string>;

export type Refs = {
  adminId: string;
  customers: IdMap;
  materials: IdMap;
  locations: IdMap;
  drivers: IdMap;
  suppliers: IdMap;
  categories: IdMap;
  vehicles: IdMap;
};

export function requireId(map: IdMap, key: string, label: string): string {
  const found = map.get(key);
  if (!found) {
    throw new Error(`${label} "${key}" not found. Run "bun run db:seed" before this script.`);
  }
  return found;
}

// `id()` in _columns.ts is typed as nullable, so null ids are skipped here and
// surface later as a "not found" error from requireId.
export function toMap(rows: { id: string | null; key: string }[]): IdMap {
  const map: IdMap = new Map();
  for (const row of rows) {
    if (row.id !== null) {
      map.set(row.key, row.id);
    }
  }
  return map;
}

export async function loadIds(tx: SeedTx, specs: WorkOrderSpec[]): Promise<Refs> {
  const codes = (pick: (s: WorkOrderSpec) => string | null): string[] => [
    ...new Set(specs.map(pick).filter((v): v is string => v !== null)),
  ];

  const [admin, customerRows, materialRows, locationRows, driverRows, supplierRows, categoryRows] =
    await Promise.all([
      tx.select({ id: users.id }).from(users).where(eq(users.username, "Admin1")).limit(1),
      tx
        .select({ id: customers.id, key: customers.code })
        .from(customers)
        .where(
          inArray(
            customers.code,
            codes((s) => s.customerCode),
          ),
        ),
      tx
        .select({ id: materials.id, key: materials.code })
        .from(materials)
        .where(
          inArray(
            materials.code,
            codes((s) => s.materialCode),
          ),
        ),
      tx
        .select({ id: locations.id, key: locations.code })
        .from(locations)
        .where(
          inArray(locations.code, [
            ...codes((s) => s.originCode),
            ...codes((s) => s.destinationCode),
          ]),
        ),
      tx
        .select({ id: drivers.id, key: drivers.code })
        .from(drivers)
        .where(
          inArray(
            drivers.code,
            codes((s) => s.driverCode),
          ),
        ),
      tx.select({ id: suppliers.id, key: suppliers.code }).from(suppliers),
      tx
        .select({ id: categories.id, key: categories.name })
        .from(categories)
        .where(eq(categories.type, "vehicle")),
    ]);

  const adminId = admin[0]?.id;
  if (!adminId) {
    throw new Error('User "Admin1" not found. Run "bun run db:seed" before this script.');
  }
  return {
    adminId,
    customers: toMap(customerRows),
    materials: toMap(materialRows),
    locations: toMap(locationRows),
    drivers: toMap(driverRows),
    suppliers: toMap(supplierRows),
    categories: toMap(categoryRows),
    vehicles: new Map(),
  };
}
