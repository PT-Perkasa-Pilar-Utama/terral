import { db } from "@/db/client";
import {
  workOrders,
  vehicles,
  suppliers,
  customers,
  drivers,
  locations,
  materials,
  categories,
} from "@/db/schema";
import { eq, and, gte, lte, inArray, isNotNull, ilike, asc } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import { alias } from "drizzle-orm/pg-core";
import { stripDeletedSuffix } from "@/lib/utils";
import type {
  FilterOptionItem,
  FilterOptionsQueryInput,
} from "../filter-options/filter-options.schema";
import type { ReportType } from "../reporting.schema";
import type { QueryClient } from "./types";

const originLocation = alias(locations, "origin_location");
const destinationLocation = alias(locations, "destination_location");

export type FilterOptionsDbQueryInput = FilterOptionsQueryInput & {
  report: ReportType;
};

export function buildReportBaseConditions(report: ReportType): SQL[] {
  const conds: SQL[] = [eq(workOrders.status, "done")];
  switch (report) {
    case "purchase-haulage":
      conds.push(eq(workOrders.vehicleType, "external"));
      break;
    case "purchase-material":
    case "sale-material":
      conds.push(eq(workOrders.orderType, "trucking_material"));
      break;
    case "sale-haulage":
      conds.push(eq(workOrders.orderType, "trucking_only"));
      break;
    case "travel-allowance":
      conds.push(eq(workOrders.hasTravelAllowance, true));
      break;
  }
  return conds;
}

export function buildAncestorConditions(params: FilterOptionsDbQueryInput): SQL[] {
  const conds: SQL[] = [];
  if (params.supplier_id && params.supplier_id.length > 0) {
    conds.push(inArray(vehicles.supplierId, params.supplier_id));
  }
  if (params.customer_id && params.customer_id.length > 0) {
    conds.push(inArray(workOrders.customerId, params.customer_id));
  }
  if (params.driver_id && params.driver_id.length > 0) {
    conds.push(inArray(workOrders.driverId, params.driver_id));
  }
  if (params.origin_id && params.origin_id.length > 0) {
    conds.push(inArray(workOrders.originLocationId, params.origin_id));
  }
  if (params.destination_id && params.destination_id.length > 0) {
    conds.push(inArray(workOrders.destinationLocationId, params.destination_id));
  }
  if (params.vehicle_category_id && params.vehicle_category_id.length > 0) {
    conds.push(inArray(vehicles.vehicleCategoryId, params.vehicle_category_id));
  }
  if (params.material_id && params.material_id.length > 0) {
    conds.push(inArray(workOrders.materialId, params.material_id));
  }
  return conds;
}

function buildTokenizedSearch(column: PgColumn, query?: string): SQL | undefined {
  if (!query) return undefined;
  const tokens = query.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return undefined;
  const conditions = tokens.map((token) => ilike(column, `%${token}%`));
  return and(...conditions);
}

export async function findReportingFilterOptions(
  params: FilterOptionsDbQueryInput,
  client: QueryClient = db,
): Promise<FilterOptionItem[]> {
  const baseConds = buildReportBaseConditions(params.report);
  const ancestorConds = buildAncestorConditions(params);

  const sharedWhere: SQL[] = [
    ...baseConds,
    gte(workOrders.orderDate, params.date_from),
    lte(workOrders.orderDate, params.date_to),
    ...ancestorConds,
  ];

  const needsVehiclesJoin = Boolean(
    (params.supplier_id && params.supplier_id.length > 0) ||
    (params.vehicle_category_id && params.vehicle_category_id.length > 0),
  );

  let rows: Array<{ id: string | null; name: string | null }> = [];

  switch (params.filter) {
    case "supplier": {
      const searchCond = buildTokenizedSearch(suppliers.name, params.q);
      const whereConds = and(...sharedWhere, isNotNull(suppliers.id), searchCond);
      rows = await client
        .selectDistinct({ id: suppliers.id, name: suppliers.name })
        .from(workOrders)
        .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
        .innerJoin(suppliers, eq(vehicles.supplierId, suppliers.id))
        .where(whereConds)
        .orderBy(asc(suppliers.name));
      break;
    }
    case "customer": {
      const searchCond = buildTokenizedSearch(customers.name, params.q);
      const whereConds = and(...sharedWhere, isNotNull(customers.id), searchCond);
      let query = client
        .selectDistinct({ id: customers.id, name: customers.name })
        .from(workOrders)
        .innerJoin(customers, eq(workOrders.customerId, customers.id));
      if (needsVehiclesJoin) {
        query = query.innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id));
      }
      rows = await query.where(whereConds).orderBy(asc(customers.name));
      break;
    }
    case "driver": {
      const searchCond = buildTokenizedSearch(drivers.name, params.q);
      const whereConds = and(...sharedWhere, isNotNull(drivers.id), searchCond);
      let query = client
        .selectDistinct({ id: drivers.id, name: drivers.name })
        .from(workOrders)
        .innerJoin(drivers, eq(workOrders.driverId, drivers.id));
      if (needsVehiclesJoin) {
        query = query.innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id));
      }
      rows = await query.where(whereConds).orderBy(asc(drivers.name));
      break;
    }
    case "origin": {
      const searchCond = buildTokenizedSearch(originLocation.name, params.q);
      const whereConds = and(...sharedWhere, isNotNull(originLocation.id), searchCond);
      let query = client
        .selectDistinct({ id: originLocation.id, name: originLocation.name })
        .from(workOrders)
        .innerJoin(originLocation, eq(workOrders.originLocationId, originLocation.id));
      if (needsVehiclesJoin) {
        query = query.innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id));
      }
      rows = await query.where(whereConds).orderBy(asc(originLocation.name));
      break;
    }
    case "destination": {
      const searchCond = buildTokenizedSearch(destinationLocation.name, params.q);
      const whereConds = and(...sharedWhere, isNotNull(destinationLocation.id), searchCond);
      let query = client
        .selectDistinct({ id: destinationLocation.id, name: destinationLocation.name })
        .from(workOrders)
        .innerJoin(
          destinationLocation,
          eq(workOrders.destinationLocationId, destinationLocation.id),
        );
      if (needsVehiclesJoin) {
        query = query.innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id));
      }
      rows = await query.where(whereConds).orderBy(asc(destinationLocation.name));
      break;
    }
    case "vehicle_category": {
      const searchCond = buildTokenizedSearch(categories.name, params.q);
      const whereConds = and(...sharedWhere, isNotNull(categories.id), searchCond);
      rows = await client
        .selectDistinct({ id: categories.id, name: categories.name })
        .from(workOrders)
        .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
        .innerJoin(categories, eq(vehicles.vehicleCategoryId, categories.id))
        .where(whereConds)
        .orderBy(asc(categories.name));
      break;
    }
    case "material": {
      const searchCond = buildTokenizedSearch(materials.name, params.q);
      const whereConds = and(...sharedWhere, isNotNull(materials.id), searchCond);
      let query = client
        .selectDistinct({ id: materials.id, name: materials.name })
        .from(workOrders)
        .innerJoin(materials, eq(workOrders.materialId, materials.id));
      if (needsVehiclesJoin) {
        query = query.innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id));
      }
      rows = await query.where(whereConds).orderBy(asc(materials.name));
      break;
    }
  }

  return rows
    .filter((r): r is { id: string; name: string } => r.id !== null && r.name !== null)
    .map((r) => ({
      id: r.id,
      name: stripDeletedSuffix(r.name),
    }));
}
