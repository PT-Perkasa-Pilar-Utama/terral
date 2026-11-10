import { db } from "@/db/client";
import { workOrders, workOrderVolumes, vehicles, materials } from "@/db/schema";
import { eq, and, gte, lte, inArray, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { REPORT_PAGE_SIZE } from "../reporting.schema";
import type { PurchaseMaterialQueryInput } from "../purchase-material/purchase-material.schema";
import { purchaseMaterialCascade } from "../reporting-cascade";
import type { QueryClient } from "./types";
import { REPORT_ROW_ORDER, originLocation } from "./shared";

export type PurchaseMaterialDbRow = {
  id: string | null;
  orderDate: string;
  deliveryOrderNumber: string | null;
  deliveryNoteNumber: string;
  plateNumber: string;
  originLocationName: string | null;
  materialName: string | null;
  loadingVolumeTons: string | null;
  loadingVolumeM3: string | null;
};

export type PurchaseMaterialAggregates = {
  totalCount: number;
  sumQtyTon: string;
  sumQtyM3: string;
};

export type PurchaseMaterialFilters = Omit<PurchaseMaterialQueryInput, "page">;

export function buildPurchaseMaterialConditions(params: PurchaseMaterialFilters): SQL | undefined {
  const cascaded = purchaseMaterialCascade(params);
  const conditions: SQL[] = [
    eq(workOrders.status, "done"),
    eq(workOrders.orderType, "trucking_material"),
    gte(workOrders.orderDate, params.date_from),
    lte(workOrders.orderDate, params.date_to),
  ];

  if (cascaded.origin_id) conditions.push(inArray(workOrders.originLocationId, cascaded.origin_id));
  if (cascaded.material_id) conditions.push(inArray(workOrders.materialId, cascaded.material_id));

  return and(...conditions);
}

function selectPurchaseMaterialRows(client: QueryClient, whereConditions: SQL | undefined) {
  return client
    .select({
      id: workOrders.id,
      orderDate: workOrders.orderDate,
      deliveryOrderNumber: workOrders.deliveryOrderNumber,
      deliveryNoteNumber: workOrders.deliveryNoteNumber,
      plateNumber: vehicles.plateNumber,
      originLocationName: originLocation.name,
      materialName: materials.name,
      loadingVolumeTons: workOrderVolumes.loadingVolumeTons,
      loadingVolumeM3: workOrderVolumes.loadingVolumeM3,
    })
    .from(workOrders)
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .leftJoin(originLocation, eq(workOrders.originLocationId, originLocation.id))
    .leftJoin(materials, eq(workOrders.materialId, materials.id))
    .leftJoin(workOrderVolumes, eq(workOrders.id, workOrderVolumes.workOrderId))
    .where(whereConditions)
    .orderBy(...REPORT_ROW_ORDER);
}

export async function findPurchaseMaterialRows(
  params: PurchaseMaterialQueryInput,
  client: QueryClient = db,
): Promise<PurchaseMaterialDbRow[]> {
  const offset = ((params.page ?? 1) - 1) * REPORT_PAGE_SIZE;

  return await selectPurchaseMaterialRows(client, buildPurchaseMaterialConditions(params))
    .limit(REPORT_PAGE_SIZE)
    .offset(offset);
}

/** Every matching row, unpaged. Used by the export. */
export async function findAllPurchaseMaterialRows(
  params: PurchaseMaterialFilters,
  client: QueryClient = db,
): Promise<PurchaseMaterialDbRow[]> {
  return await selectPurchaseMaterialRows(client, buildPurchaseMaterialConditions(params));
}

export async function countAndSumPurchaseMaterial(
  params: PurchaseMaterialFilters,
  client: QueryClient = db,
): Promise<PurchaseMaterialAggregates> {
  const whereConditions = buildPurchaseMaterialConditions(params);

  const [agg] = await client
    .select({
      totalCount: sql<number>`count(*)::int`,
      sumQtyTon: sql<string>`coalesce(sum(${workOrderVolumes.loadingVolumeTons}), 0)::text`,
      sumQtyM3: sql<string>`coalesce(sum(${workOrderVolumes.loadingVolumeM3}), 0)::text`,
    })
    .from(workOrders)
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .leftJoin(originLocation, eq(workOrders.originLocationId, originLocation.id))
    .leftJoin(materials, eq(workOrders.materialId, materials.id))
    .leftJoin(workOrderVolumes, eq(workOrders.id, workOrderVolumes.workOrderId))
    .where(whereConditions);

  return {
    totalCount: agg?.totalCount ?? 0,
    sumQtyTon: agg?.sumQtyTon ?? "0",
    sumQtyM3: agg?.sumQtyM3 ?? "0",
  };
}
