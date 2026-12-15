import { db } from "@/db/client";
import { workOrders, drivers, vehicles, categories, materials, vouchers } from "@/db/schema";
import { eq, and, gte, lte, inArray, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { REPORT_PAGE_SIZE } from "../reporting.schema";
import type { TravelAllowanceQueryInput } from "../travel-allowance/travel-allowance.schema";
import { travelAllowanceCascade } from "../reporting-cascade";
import type { QueryClient } from "./types";
import { REPORT_ROW_ORDER, destinationLocation, originLocation } from "./shared";

export type TravelAllowanceDbRow = {
  id: string | null;
  orderDate: string;
  driverName: string | null;
  plateNumber: string;
  vehicleCategoryName: string | null;
  deliveryNoteNumber: string;
  materialName: string | null;
  originName: string | null;
  destinationName: string | null;
  travelAllowanceAmount: string;
};

export type TravelAllowanceAggregates = {
  totalCount: number;
  sumTravelAllowance: string;
};

export type TravelAllowanceFilters = Omit<TravelAllowanceQueryInput, "page">;

export function redeemedPrimaryTravelAllowanceAmount(): SQL<string> {
  return sql<string>`coalesce(
    (
      select ${vouchers.amount}
      from ${vouchers}
      where ${vouchers.workOrderId} = ${workOrders.id}
        and ${vouchers.type} = ${"primary"}
        and ${vouchers.status} = ${"redeemed"}
      order by ${vouchers.redeemedAt} desc
      limit 1
    ),
    0
  )`;
}

export function buildTravelAllowanceConditions(params: TravelAllowanceFilters): SQL | undefined {
  const cascaded = travelAllowanceCascade(params);
  const conditions: SQL[] = [
    eq(workOrders.status, "done"),
    eq(workOrders.hasTravelAllowance, true),
    gte(workOrders.orderDate, params.date_from),
    lte(workOrders.orderDate, params.date_to),
  ];

  if (cascaded.driver_id) conditions.push(inArray(workOrders.driverId, cascaded.driver_id));
  if (cascaded.origin_id) {
    conditions.push(inArray(workOrders.originLocationId, cascaded.origin_id));
  }
  if (cascaded.destination_id) {
    conditions.push(inArray(workOrders.destinationLocationId, cascaded.destination_id));
  }
  if (cascaded.vehicle_category_id) {
    conditions.push(inArray(vehicles.vehicleCategoryId, cascaded.vehicle_category_id));
  }

  return and(...conditions);
}

function selectTravelAllowanceRows(client: QueryClient, whereConditions: SQL | undefined) {
  return client
    .select({
      id: workOrders.id,
      orderDate: workOrders.orderDate,
      driverName: drivers.name,
      plateNumber: vehicles.plateNumber,
      vehicleCategoryName: categories.name,
      deliveryNoteNumber: workOrders.deliveryNoteNumber,
      materialName: materials.name,
      originName: originLocation.name,
      destinationName: destinationLocation.name,
      travelAllowanceAmount: redeemedPrimaryTravelAllowanceAmount(),
    })
    .from(workOrders)
    .innerJoin(drivers, eq(workOrders.driverId, drivers.id))
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .leftJoin(categories, eq(vehicles.vehicleCategoryId, categories.id))
    .leftJoin(originLocation, eq(workOrders.originLocationId, originLocation.id))
    .leftJoin(destinationLocation, eq(workOrders.destinationLocationId, destinationLocation.id))
    .leftJoin(materials, eq(workOrders.materialId, materials.id))
    .where(whereConditions)
    .orderBy(...REPORT_ROW_ORDER);
}

export async function findTravelAllowanceRows(
  params: TravelAllowanceQueryInput,
  client: QueryClient = db,
): Promise<TravelAllowanceDbRow[]> {
  const offset = ((params.page ?? 1) - 1) * REPORT_PAGE_SIZE;

  return await selectTravelAllowanceRows(client, buildTravelAllowanceConditions(params))
    .limit(REPORT_PAGE_SIZE)
    .offset(offset);
}

/** Every matching row, unpaged. Used by the export. */
export async function findAllTravelAllowanceRows(
  params: TravelAllowanceFilters,
  client: QueryClient = db,
): Promise<TravelAllowanceDbRow[]> {
  return await selectTravelAllowanceRows(client, buildTravelAllowanceConditions(params));
}

export async function countAndSumTravelAllowance(
  params: TravelAllowanceFilters,
  client: QueryClient = db,
): Promise<TravelAllowanceAggregates> {
  const whereConditions = buildTravelAllowanceConditions(params);

  const [agg] = await client
    .select({
      totalCount: sql<number>`count(*)::int`,
      sumTravelAllowance: sql<string>`coalesce(sum(${redeemedPrimaryTravelAllowanceAmount()}), 0)::text`,
    })
    .from(workOrders)
    .innerJoin(drivers, eq(workOrders.driverId, drivers.id))
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .leftJoin(categories, eq(vehicles.vehicleCategoryId, categories.id))
    .leftJoin(originLocation, eq(workOrders.originLocationId, originLocation.id))
    .leftJoin(destinationLocation, eq(workOrders.destinationLocationId, destinationLocation.id))
    .leftJoin(materials, eq(workOrders.materialId, materials.id))
    .where(whereConditions);

  return {
    totalCount: agg?.totalCount ?? 0,
    sumTravelAllowance: agg?.sumTravelAllowance ?? "0",
  };
}
