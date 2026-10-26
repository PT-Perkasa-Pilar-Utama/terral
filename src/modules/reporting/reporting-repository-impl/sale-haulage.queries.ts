import { db } from "@/db/client";
import { workOrders, workOrderVolumes, vehicles, customers, materials } from "@/db/schema";
import { eq, and, gte, lte, inArray, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { REPORT_PAGE_SIZE } from "../reporting.schema";
import type { SaleHaulageQueryInput } from "../sale-haulage/sale-haulage.schema";
import { saleHaulageCascade } from "../reporting-cascade";
import type { QueryClient } from "./types";
import { REPORT_ROW_ORDER, destinationLocation, originLocation } from "./shared";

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

export type SaleHaulageFilters = Omit<SaleHaulageQueryInput, "page" | "quantity_type">;

export function buildSaleHaulageConditions(params: SaleHaulageFilters): SQL | undefined {
  const cascaded = saleHaulageCascade(params);
  const conditions: SQL[] = [
    eq(workOrders.status, "done"),
    eq(workOrders.orderType, "trucking_only"),
    gte(workOrders.orderDate, params.date_from),
    lte(workOrders.orderDate, params.date_to),
  ];

  if (cascaded.customer_id) conditions.push(inArray(workOrders.customerId, cascaded.customer_id));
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

function selectSaleHaulageRows(client: QueryClient, whereConditions: SQL | undefined) {
  return client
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
    .orderBy(...REPORT_ROW_ORDER);
}

export async function findSaleHaulageRows(
  params: SaleHaulageQueryInput,
  client: QueryClient = db,
): Promise<SaleHaulageDbRow[]> {
  const offset = ((params.page ?? 1) - 1) * REPORT_PAGE_SIZE;

  return await selectSaleHaulageRows(client, buildSaleHaulageConditions(params))
    .limit(REPORT_PAGE_SIZE)
    .offset(offset);
}

/** Every matching row, unpaged. Used by the export. */
export async function findAllSaleHaulageRows(
  params: SaleHaulageFilters,
  client: QueryClient = db,
): Promise<SaleHaulageDbRow[]> {
  return await selectSaleHaulageRows(client, buildSaleHaulageConditions(params));
}

export async function countAndSumSaleHaulage(
  params: SaleHaulageFilters,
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
