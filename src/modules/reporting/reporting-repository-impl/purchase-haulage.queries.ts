import { db } from "@/db/client";
import { workOrders, workOrderVolumes, vehicles, suppliers, materials } from "@/db/schema";
import { eq, and, gte, lte, inArray, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { REPORT_PAGE_SIZE } from "../reporting.schema";
import type { PurchaseHaulageQueryInput } from "../purchase-haulage/purchase-haulage.schema";
import { purchaseHaulageCascade } from "../reporting-cascade";
import type { QueryClient } from "./types";
import { REPORT_ROW_ORDER, destinationLocation, originLocation } from "./shared";

export type PurchaseHaulageDbRow = {
  id: string | null;
  orderDate: string;
  deliveryNoteNumber: string;
  plateNumber: string;
  supplierName: string | null;
  originName: string | null;
  destinationName: string | null;
  materialName: string | null;
  unloadingVolumeTons: string | null;
  unloadingVolumeM3: string | null;
};

export type PurchaseHaulageAggregates = {
  totalCount: number;
  sumQtyTon: string;
  sumQtyM3: string;
};

export type PurchaseHaulageFilters = Omit<PurchaseHaulageQueryInput, "page">;

export function buildPurchaseHaulageConditions(params: PurchaseHaulageFilters): SQL | undefined {
  const cascaded = purchaseHaulageCascade(params);
  const conditions: SQL[] = [
    eq(workOrders.status, "done"),
    eq(workOrders.vehicleType, "external"),
    gte(workOrders.orderDate, params.date_from),
    lte(workOrders.orderDate, params.date_to),
  ];

  if (cascaded.supplier_id) conditions.push(inArray(vehicles.supplierId, cascaded.supplier_id));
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

function selectPurchaseHaulageRows(client: QueryClient, whereConditions: SQL | undefined) {
  return client
    .select({
      id: workOrders.id,
      orderDate: workOrders.orderDate,
      deliveryNoteNumber: workOrders.deliveryNoteNumber,
      plateNumber: vehicles.plateNumber,
      supplierName: suppliers.name,
      originName: originLocation.name,
      destinationName: destinationLocation.name,
      materialName: materials.name,
      unloadingVolumeTons: workOrderVolumes.unloadingVolumeTons,
      unloadingVolumeM3: workOrderVolumes.unloadingVolumeM3,
    })
    .from(workOrders)
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .leftJoin(suppliers, eq(vehicles.supplierId, suppliers.id))
    .innerJoin(originLocation, eq(workOrders.originLocationId, originLocation.id))
    .innerJoin(destinationLocation, eq(workOrders.destinationLocationId, destinationLocation.id))
    .leftJoin(materials, eq(workOrders.materialId, materials.id))
    .leftJoin(workOrderVolumes, eq(workOrders.id, workOrderVolumes.workOrderId))
    .where(whereConditions)
    .orderBy(...REPORT_ROW_ORDER);
}

export async function findPurchaseHaulageRows(
  params: PurchaseHaulageQueryInput,
  client: QueryClient = db,
): Promise<PurchaseHaulageDbRow[]> {
  const offset = ((params.page ?? 1) - 1) * REPORT_PAGE_SIZE;

  return await selectPurchaseHaulageRows(client, buildPurchaseHaulageConditions(params))
    .limit(REPORT_PAGE_SIZE)
    .offset(offset);
}

/** Every matching row, unpaged. Used by the export. */
export async function findAllPurchaseHaulageRows(
  params: PurchaseHaulageFilters,
  client: QueryClient = db,
): Promise<PurchaseHaulageDbRow[]> {
  return await selectPurchaseHaulageRows(client, buildPurchaseHaulageConditions(params));
}

export async function countAndSumPurchaseHaulage(
  params: PurchaseHaulageFilters,
  client: QueryClient = db,
): Promise<PurchaseHaulageAggregates> {
  const whereConditions = buildPurchaseHaulageConditions(params);

  const [agg] = await client
    .select({
      totalCount: sql<number>`count(*)::int`,
      sumQtyTon: sql<string>`coalesce(sum(${workOrderVolumes.unloadingVolumeTons}), 0)::text`,
      sumQtyM3: sql<string>`coalesce(sum(${workOrderVolumes.unloadingVolumeM3}), 0)::text`,
    })
    .from(workOrders)
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .leftJoin(suppliers, eq(vehicles.supplierId, suppliers.id))
    .innerJoin(originLocation, eq(workOrders.originLocationId, originLocation.id))
    .innerJoin(destinationLocation, eq(workOrders.destinationLocationId, destinationLocation.id))
    .leftJoin(materials, eq(workOrders.materialId, materials.id))
    .leftJoin(workOrderVolumes, eq(workOrders.id, workOrderVolumes.workOrderId))
    .where(whereConditions);

  return {
    totalCount: agg?.totalCount ?? 0,
    sumQtyTon: agg?.sumQtyTon ?? "0",
    sumQtyM3: agg?.sumQtyM3 ?? "0",
  };
}
