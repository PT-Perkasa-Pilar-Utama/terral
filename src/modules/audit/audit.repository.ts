import { db } from "@/db/client";
import {
  auditLogs,
  users,
  workOrders,
  drivers,
  vehicles,
  locations,
  materials,
  customers,
  suppliers,
  vehicleCategories,
} from "@/db/schema";
import { eq, and, or, count, desc, gte, lte, inArray, sql, ilike } from "drizzle-orm";
import type { SQL, Column } from "drizzle-orm";
import type { AuditListQuery } from "./list/list.schema";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type QueryClient = any;

export type AuditLogWithRelations = {
  id: string;
  module: string;
  entityType: string;
  entityId: string;
  action: string;
  beforeState: unknown;
  afterState: unknown;
  ipAddress: string | null;
  createdAt: Date;
  user: {
    id: string;
    name: string;
    username: string;
  } | null;
  // Joins for record_label
  workOrderDisplayNumber: string | null;
  workOrderNumber: string | null;
  driverName: string | null;
  driverCode: string | null;
  vehiclePlate: string | null;
  locationName: string | null;
  locationCode: string | null;
  materialName: string | null;
  materialCode: string | null;
  customerName: string | null;
  customerCode: string | null;
  supplierName: string | null;
  supplierCode: string | null;
};

async function buildConditions(
  params: Omit<AuditListQuery, "page" | "limit">,
  client: QueryClient,
) {
  const conditions = [];

  const moduleVal = params.module ?? "work_orders";
  const actionVal = params.action ?? "update";

  conditions.push(eq(auditLogs.module, moduleVal));
  conditions.push(eq(auditLogs.action, actionVal));

  if (params.user_id) {
    conditions.push(eq(auditLogs.userId, params.user_id));
  }

  if (params.date_from) {
    conditions.push(gte(auditLogs.createdAt, new Date(`${params.date_from}T00:00:00.000Z`)));
  }

  if (params.date_to) {
    conditions.push(lte(auditLogs.createdAt, new Date(`${params.date_to}T23:59:59.999Z`)));
  }

  if (params.record_id) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      params.record_id,
    );
    const orConds: SQL[] = [];

    if (isUuid) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- Drizzle UUID column type workaround: entityId is typed as AnyColumn but eq() overload expects Column
      orConds.push(eq(auditLogs.entityId as unknown as Column, params.record_id));
    }

    // Lookup matching work orders by number or display number
    const wos = await client
      .select({ id: workOrders.id })
      .from(workOrders)
      .where(
        or(
          eq(workOrders.workOrderNumber, params.record_id),
          eq(workOrders.displayNumber, params.record_id),
        ),
      );
    const workOrderIds = wos
      .map((w: { id: string | null }) => w.id)
      .filter((id: string | null): id is string => id !== null);

    if (workOrderIds.length > 0) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- Drizzle UUID column type workaround: entityId is typed as AnyColumn but inArray() overload expects Column
      orConds.push(inArray(auditLogs.entityId as unknown as Column, workOrderIds));
    }

    if (orConds.length === 0) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- Drizzle UUID column type workaround
      orConds.push(
        eq(auditLogs.entityId as unknown as Column, "00000000-0000-0000-0000-000000000000"),
      );
    }

    conditions.push(or(...orConds));
  }

  return conditions.length > 0 ? and(...conditions) : undefined;
}

export async function findAuditLogs(
  params: AuditListQuery,
  tx?: QueryClient,
): Promise<AuditLogWithRelations[]> {
  const client = tx ?? db;
  const limitValue = params.maxrecord ?? params.limit;
  const offset = (params.page - 1) * params.limit;
  const whereClause = await buildConditions(params, client);

  const rows = await client
    .select({
      id: auditLogs.id,
      module: auditLogs.module,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      action: auditLogs.action,
      beforeState: auditLogs.beforeState,
      afterState: auditLogs.afterState,
      ipAddress: auditLogs.ipAddress,
      createdAt: auditLogs.createdAt,
      user: {
        id: users.id,
        name: users.name,
        username: users.username,
      },
      workOrderDisplayNumber: workOrders.displayNumber,
      workOrderNumber: workOrders.workOrderNumber,
      driverName: drivers.name,
      driverCode: drivers.code,
      vehiclePlate: vehicles.plateNumber,
      locationName: locations.name,
      locationCode: locations.code,
      materialName: materials.name,
      materialCode: materials.code,
      customerName: customers.name,
      customerCode: customers.code,
      supplierName: suppliers.name,
      supplierCode: suppliers.code,
    })
    .from(auditLogs)
    .leftJoin(users, eq(auditLogs.userId, users.id))
    .leftJoin(workOrders, eq(auditLogs.entityId, workOrders.id))
    .leftJoin(drivers, eq(auditLogs.entityId, drivers.id))
    .leftJoin(vehicles, eq(auditLogs.entityId, vehicles.id))
    .leftJoin(locations, eq(auditLogs.entityId, locations.id))
    .leftJoin(materials, eq(auditLogs.entityId, materials.id))
    .leftJoin(customers, eq(auditLogs.entityId, customers.id))
    .leftJoin(suppliers, eq(auditLogs.entityId, suppliers.id))
    .where(whereClause)
    .orderBy(desc(auditLogs.createdAt))
    .limit(limitValue)
    .offset(offset);

  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- Drizzle join inference does not narrow to AuditLogWithRelations
  return rows as AuditLogWithRelations[];
}

export async function countAuditLogs(params: AuditListQuery, tx?: QueryClient): Promise<number> {
  const client = tx ?? db;
  const whereClause = await buildConditions(params, client);

  const [result] = await client.select({ total: count() }).from(auditLogs).where(whereClause);

  return result?.total ?? 0;
}

/**
 * Bulk-resolves a set of UUIDs to their human-readable labels across all entity tables.
 * Returns a Map of uuid → display string (name or plate number).
 */
export async function resolveEntityNames(
  ids: string[],
  tx?: QueryClient,
): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();
  const client = tx ?? db;

  const [custRows, matRows, locRows, drvRows, vehRows, splRows, catRows] = await Promise.all([
    client
      .select({ id: customers.id, name: customers.name })
      .from(customers)
      .where(inArray(customers.id, ids)),
    client
      .select({ id: materials.id, name: materials.name })
      .from(materials)
      .where(inArray(materials.id, ids)),
    client
      .select({ id: locations.id, name: locations.name })
      .from(locations)
      .where(inArray(locations.id, ids)),
    client
      .select({ id: drivers.id, name: drivers.name })
      .from(drivers)
      .where(inArray(drivers.id, ids)),
    client
      .select({ id: vehicles.id, plateNumber: vehicles.plateNumber })
      .from(vehicles)
      .where(inArray(vehicles.id, ids)),
    client
      .select({ id: suppliers.id, name: suppliers.name })
      .from(suppliers)
      .where(inArray(suppliers.id, ids)),
    client
      .select({ id: vehicleCategories.id, name: vehicleCategories.name })
      .from(vehicleCategories)
      .where(inArray(vehicleCategories.id, ids)),
  ]);

  const nameMap = new Map<string, string>();
  for (const r of custRows) if (r.id && r.name) nameMap.set(r.id, r.name);
  for (const r of matRows) if (r.id && r.name) nameMap.set(r.id, r.name);
  for (const r of locRows) if (r.id && r.name) nameMap.set(r.id, r.name);
  for (const r of drvRows) if (r.id && r.name) nameMap.set(r.id, r.name);
  for (const r of splRows) if (r.id && r.name) nameMap.set(r.id, r.name);
  for (const r of catRows) if (r.id && r.name) nameMap.set(r.id, r.name);
  for (const r of vehRows) if (r.id && r.plateNumber) nameMap.set(r.id, r.plateNumber);
  return nameMap;
}

export async function findAuditLogsForExport(
  params: Omit<AuditListQuery, "page" | "limit">,
  tx?: QueryClient,
): Promise<AuditLogWithRelations[]> {
  const client = tx ?? db;
  const whereClause = await buildConditions(params, client);

  const rows = await client
    .select({
      id: auditLogs.id,
      module: auditLogs.module,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      action: auditLogs.action,
      beforeState: auditLogs.beforeState,
      afterState: auditLogs.afterState,
      ipAddress: auditLogs.ipAddress,
      createdAt: auditLogs.createdAt,
      user: {
        id: users.id,
        name: users.name,
        username: users.username,
      },
      workOrderDisplayNumber: workOrders.displayNumber,
      workOrderNumber: workOrders.workOrderNumber,
      driverName: drivers.name,
      driverCode: drivers.code,
      vehiclePlate: vehicles.plateNumber,
      locationName: locations.name,
      locationCode: locations.code,
      materialName: materials.name,
      materialCode: materials.code,
      customerName: customers.name,
      customerCode: customers.code,
      supplierName: suppliers.name,
      supplierCode: suppliers.code,
    })
    .from(auditLogs)
    .leftJoin(users, eq(auditLogs.userId, users.id))
    .leftJoin(workOrders, eq(auditLogs.entityId, workOrders.id))
    .leftJoin(drivers, eq(auditLogs.entityId, drivers.id))
    .leftJoin(vehicles, eq(auditLogs.entityId, vehicles.id))
    .leftJoin(locations, eq(auditLogs.entityId, locations.id))
    .leftJoin(materials, eq(auditLogs.entityId, materials.id))
    .leftJoin(customers, eq(auditLogs.entityId, customers.id))
    .leftJoin(suppliers, eq(auditLogs.entityId, suppliers.id))
    .where(whereClause)
    .orderBy(desc(auditLogs.createdAt))
    .limit(10000);

  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- Drizzle join inference does not narrow to AuditLogWithRelations
  return rows as AuditLogWithRelations[];
}

export type AuditRecordOptionRow = {
  workOrderNumber: string;
  displayNumber: string | null;
  changeCount: number;
  lastChangedAt: Date;
};

export async function findRecordOptions(
  params: { q: string; limit: number },
  tx?: QueryClient,
): Promise<AuditRecordOptionRow[]> {
  const client = tx ?? db;

  const searchPattern = `%${params.q}%`;
  const whereConds = [eq(auditLogs.module, "work_orders"), eq(auditLogs.entityType, "work_order")];

  if (params.q) {
    whereConds.push(
      or(
        ilike(workOrders.workOrderNumber, searchPattern),
        ilike(workOrders.displayNumber, searchPattern),
      ) as SQL,
    );
  }

  const rows = await client
    .select({
      workOrderNumber: workOrders.workOrderNumber,
      displayNumber: workOrders.displayNumber,
      changeCount: sql<number>`count(${auditLogs.id})`.mapWith(Number),
      lastChangedAt: sql<Date>`max(${auditLogs.createdAt})`,
    })
    .from(auditLogs)
    .innerJoin(workOrders, eq(auditLogs.entityId, workOrders.id))
    .where(and(...whereConds))
    .groupBy(workOrders.id, workOrders.workOrderNumber, workOrders.displayNumber)
    .orderBy(desc(sql`max(${auditLogs.createdAt})`))
    .limit(params.limit);

  return rows as AuditRecordOptionRow[];
}
