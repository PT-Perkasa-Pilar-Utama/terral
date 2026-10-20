import { db } from "@/db/client";
import {
  workOrders,
  workOrderVolumes,
  vehicles,
  customers,
  locations,
  materials,
} from "@/db/schema";
import { eq, and, gte, lte, inArray, sql, asc, desc } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { SaleHaulageQueryInput } from "../sale-haulage/sale-haulage.schema";
import type { QueryClient } from "./types";

const originLocation = alias(locations, "origin_location");
const destinationLocation = alias(locations, "destination_location");

export type SaleHaulageDbRow = {
  id: string | null;
  orderDate: string;
  deliveryNoteNumber: string;
  plateNumber: string;
  customerName: string | null;
  originName: string | null;
  destinationName: string | null;
  materialName: string | null;
  loadingVolumeTons: string | null;
  loadingVolumeM3: string | null;
  unloadingVolumeTons: string | null;
  unloadingVolumeM3: string | null;
  volumeDifferenceTons: string | null;
  volumeDifferenceM3: string | null;
};

export type SaleHaulageAggregates = {
  totalCount: number;
  sumLoadingTon: string;
  sumLoadingM3: string;
  sumUnloadingTon: string;
  sumUnloadingM3: string;
  sumSelisihTon: string;
  sumSelisihM3: string;
};

export function buildSaleHaulageConditions(params: {
  date_from: string;
  date_to: string;
  customer_id?: string[] | undefined;
  origin_id?: string[] | undefined;
  destination_id?: string[] | undefined;
  vehicle_category_id?: string[] | undefined;
}): SQL | undefined {
  const conditions: SQL[] = [
    eq(workOrders.status, "done"),
    eq(workOrders.orderType, "trucking_only"),
    gte(workOrders.orderDate, params.date_from),
    lte(workOrders.orderDate, params.date_to),
  ];

  // Cascading chain: customer_id -> origin_id -> destination_id -> vehicle_category_id
  if (params.customer_id && params.customer_id.length > 0) {
    conditions.push(inArray(workOrders.customerId, params.customer_id));

    if (params.origin_id && params.origin_id.length > 0) {
      conditions.push(inArray(workOrders.originLocationId, params.origin_id));

      if (params.destination_id && params.destination_id.length > 0) {
        conditions.push(inArray(workOrders.destinationLocationId, params.destination_id));

        if (params.vehicle_category_id && params.vehicle_category_id.length > 0) {
          conditions.push(inArray(vehicles.vehicleCategoryId, params.vehicle_category_id));
        }
      }
    }
  }

  return and(...conditions);
}

function getSaleHaulageSortColumn(sort?: string) {
  switch (sort) {
    case "no_sj_bds":
      return workOrders.deliveryNoteNumber;
    case "qty_loading_ton":
      return workOrderVolumes.loadingVolumeTons;
    case "qty_loading_m3":
      return workOrderVolumes.loadingVolumeM3;
    case "qty_unloading_ton":
      return workOrderVolumes.unloadingVolumeTons;
    case "qty_unloading_m3":
      return workOrderVolumes.unloadingVolumeM3;
    case "selisih_ton":
      return workOrderVolumes.volumeDifferenceTons;
    case "selisih_m3":
      return workOrderVolumes.volumeDifferenceM3;
    case "tanggal":
    default:
      return workOrders.orderDate;
  }
}

export async function findSaleHaulageRows(
  params: SaleHaulageQueryInput,
  client: QueryClient = db,
): Promise<SaleHaulageDbRow[]> {
  const whereConditions = buildSaleHaulageConditions(params);
  const sortCol = getSaleHaulageSortColumn(params.sort);
  const direction = params.order === "desc" ? desc(sortCol) : asc(sortCol);
  const orderBy = [direction, asc(workOrders.orderDate), asc(workOrders.id)];

  const page = params.page ?? 1;
  const limit = 10;
  const offset = (page - 1) * limit;

  return await client
    .select({
      id: workOrders.id,
      orderDate: workOrders.orderDate,
      deliveryNoteNumber: workOrders.deliveryNoteNumber,
      plateNumber: vehicles.plateNumber,
      customerName: customers.name,
      originName: originLocation.name,
      destinationName: destinationLocation.name,
      materialName: materials.name,
      loadingVolumeTons: workOrderVolumes.loadingVolumeTons,
      loadingVolumeM3: workOrderVolumes.loadingVolumeM3,
      unloadingVolumeTons: workOrderVolumes.unloadingVolumeTons,
      unloadingVolumeM3: workOrderVolumes.unloadingVolumeM3,
      volumeDifferenceTons: workOrderVolumes.volumeDifferenceTons,
      volumeDifferenceM3: workOrderVolumes.volumeDifferenceM3,
    })
    .from(workOrders)
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .leftJoin(customers, eq(workOrders.customerId, customers.id))
    .leftJoin(originLocation, eq(workOrders.originLocationId, originLocation.id))
    .leftJoin(destinationLocation, eq(workOrders.destinationLocationId, destinationLocation.id))
    .leftJoin(materials, eq(workOrders.materialId, materials.id))
    .leftJoin(workOrderVolumes, eq(workOrders.id, workOrderVolumes.workOrderId))
    .where(whereConditions)
    .orderBy(...orderBy)
    .limit(limit)
    .offset(offset);
}

export async function countAndSumSaleHaulage(
  params: SaleHaulageQueryInput,
  client: QueryClient = db,
): Promise<SaleHaulageAggregates> {
  const whereConditions = buildSaleHaulageConditions(params);

  const [agg] = await client
    .select({
      totalCount: sql<number>`count(*)::int`,
      sumLoadingTon: sql<string>`coalesce(sum(${workOrderVolumes.loadingVolumeTons}), 0)::text`,
      sumLoadingM3: sql<string>`coalesce(sum(${workOrderVolumes.loadingVolumeM3}), 0)::text`,
      sumUnloadingTon: sql<string>`coalesce(sum(${workOrderVolumes.unloadingVolumeTons}), 0)::text`,
      sumUnloadingM3: sql<string>`coalesce(sum(${workOrderVolumes.unloadingVolumeM3}), 0)::text`,
      sumSelisihTon: sql<string>`coalesce(sum(${workOrderVolumes.volumeDifferenceTons}), 0)::text`,
      sumSelisihM3: sql<string>`coalesce(sum(${workOrderVolumes.volumeDifferenceM3}), 0)::text`,
    })
    .from(workOrders)
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .leftJoin(customers, eq(workOrders.customerId, customers.id))
    .leftJoin(originLocation, eq(workOrders.originLocationId, originLocation.id))
    .leftJoin(destinationLocation, eq(workOrders.destinationLocationId, destinationLocation.id))
    .leftJoin(materials, eq(workOrders.materialId, materials.id))
    .leftJoin(workOrderVolumes, eq(workOrders.id, workOrderVolumes.workOrderId))
    .where(whereConditions);

  return {
    totalCount: agg?.totalCount ?? 0,
    sumLoadingTon: agg?.sumLoadingTon ?? "0",
    sumLoadingM3: agg?.sumLoadingM3 ?? "0",
    sumUnloadingTon: agg?.sumUnloadingTon ?? "0",
    sumUnloadingM3: agg?.sumUnloadingM3 ?? "0",
    sumSelisihTon: agg?.sumSelisihTon ?? "0",
    sumSelisihM3: agg?.sumSelisihM3 ?? "0",
  };
}
