import { db } from "@/db/client";
import { workOrders, drivers, vehicles, categories, locations, materials } from "@/db/schema";
import { eq, and, gte, lte, inArray, sql, asc, desc } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { TravelAllowanceQueryInput } from "../travel-allowance/travel-allowance.schema";
import type { QueryClient } from "./types";

const originLocation = alias(locations, "origin_location");
const destinationLocation = alias(locations, "destination_location");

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

export function buildTravelAllowanceConditions(params: {
  date_from: string;
  date_to: string;
  driver_id?: string[] | undefined;
  origin_id?: string[] | undefined;
  destination_id?: string[] | undefined;
  vehicle_category_id?: string[] | undefined;
}): SQL | undefined {
  const conditions: SQL[] = [
    eq(workOrders.status, "done"),
    eq(workOrders.hasTravelAllowance, true),
    gte(workOrders.orderDate, params.date_from),
    lte(workOrders.orderDate, params.date_to),
  ];

  // Cascading chain: driver_id gates origin_id & vehicle_category_id; origin_id gates destination_id
  if (params.driver_id && params.driver_id.length > 0) {
    conditions.push(inArray(workOrders.driverId, params.driver_id));

    if (params.origin_id && params.origin_id.length > 0) {
      conditions.push(inArray(workOrders.originLocationId, params.origin_id));

      if (params.destination_id && params.destination_id.length > 0) {
        conditions.push(inArray(workOrders.destinationLocationId, params.destination_id));
      }
    }

    if (params.vehicle_category_id && params.vehicle_category_id.length > 0) {
      conditions.push(inArray(vehicles.vehicleCategoryId, params.vehicle_category_id));
    }
  }

  return and(...conditions);
}

function getTravelAllowanceSortColumn(sort?: string) {
  switch (sort) {
    case "no_sj_bds":
      return workOrders.deliveryNoteNumber;
    case "uang_jalan":
      return workOrders.travelAllowanceAmount;
    case "tanggal":
    default:
      return workOrders.orderDate;
  }
}

export async function findTravelAllowanceRows(
  params: TravelAllowanceQueryInput,
  client: QueryClient = db,
): Promise<TravelAllowanceDbRow[]> {
  const whereConditions = buildTravelAllowanceConditions(params);
  const sortCol = getTravelAllowanceSortColumn(params.sort);
  const direction = params.order === "desc" ? desc(sortCol) : asc(sortCol);
  const orderBy = [direction, asc(workOrders.orderDate), asc(workOrders.id)];

  const page = params.page ?? 1;
  const limit = 10;
  const offset = (page - 1) * limit;

  return await client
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
      travelAllowanceAmount: workOrders.travelAllowanceAmount,
    })
    .from(workOrders)
    .innerJoin(drivers, eq(workOrders.driverId, drivers.id))
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .leftJoin(categories, eq(vehicles.vehicleCategoryId, categories.id))
    .leftJoin(originLocation, eq(workOrders.originLocationId, originLocation.id))
    .leftJoin(destinationLocation, eq(workOrders.destinationLocationId, destinationLocation.id))
    .leftJoin(materials, eq(workOrders.materialId, materials.id))
    .where(whereConditions)
    .orderBy(...orderBy)
    .limit(limit)
    .offset(offset);
}

export async function countAndSumTravelAllowance(
  params: TravelAllowanceQueryInput,
  client: QueryClient = db,
): Promise<TravelAllowanceAggregates> {
  const whereConditions = buildTravelAllowanceConditions(params);

  const [agg] = await client
    .select({
      totalCount: sql<number>`count(*)::int`,
      sumTravelAllowance: sql<string>`coalesce(sum(${workOrders.travelAllowanceAmount}), 0)::text`,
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
