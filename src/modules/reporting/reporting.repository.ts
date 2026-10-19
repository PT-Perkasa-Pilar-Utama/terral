import { db } from "@/db/client";
import {
  workOrders,
  workOrderVolumes,
  vehicles,
  suppliers,
  locations,
  materials,
} from "@/db/schema";
import { eq, and, gte, lte, inArray, sql, asc, desc } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { PurchaseHaulageQueryInput } from "./purchase-haulage/purchase-haulage.schema";

const originLocation = alias(locations, "origin_location");
const destinationLocation = alias(locations, "destination_location");

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type QueryClient = typeof db | Tx;

export type PurchaseHaulageDbRow = {
  id: string | null;
  orderDate: string;
  deliveryNoteNumber: string;
  plateNumber: string;
  supplierName: string | null;
  originName: string | null;
  destinationName: string | null;
  materialName: string | null;
  loadingVolumeTons: string | null;
  loadingVolumeM3: string | null;
};

export type PurchaseHaulageAggregates = {
  totalCount: number;
  sumQtyTon: string;
  sumQtyM3: string;
};

export function buildPurchaseHaulageConditions(params: PurchaseHaulageQueryInput): SQL | undefined {
  const conditions: SQL[] = [
    eq(workOrders.status, "done"),
    eq(workOrders.vehicleType, "external"),
    gte(workOrders.orderDate, params.date_from),
    lte(workOrders.orderDate, params.date_to),
  ];

  // Cascading filters: child is only honored when its parent is set
  if (params.supplier_id && params.supplier_id.length > 0) {
    conditions.push(inArray(vehicles.supplierId, params.supplier_id));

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

function getPurchaseHaulageSortColumn(sort?: string) {
  switch (sort) {
    case "no_sj_bds":
      return workOrders.deliveryNoteNumber;
    case "qty_ton":
      return workOrderVolumes.loadingVolumeTons;
    case "qty_m3":
      return workOrderVolumes.loadingVolumeM3;
    case "tanggal":
    default:
      return workOrders.orderDate;
  }
}

export async function findPurchaseHaulageRows(
  params: PurchaseHaulageQueryInput,
  client: QueryClient = db,
): Promise<PurchaseHaulageDbRow[]> {
  const whereConditions = buildPurchaseHaulageConditions(params);
  const sortCol = getPurchaseHaulageSortColumn(params.sort);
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
      supplierName: suppliers.name,
      originName: originLocation.name,
      destinationName: destinationLocation.name,
      materialName: materials.name,
      loadingVolumeTons: workOrderVolumes.loadingVolumeTons,
      loadingVolumeM3: workOrderVolumes.loadingVolumeM3,
    })
    .from(workOrders)
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .leftJoin(suppliers, eq(vehicles.supplierId, suppliers.id))
    .innerJoin(originLocation, eq(workOrders.originLocationId, originLocation.id))
    .innerJoin(destinationLocation, eq(workOrders.destinationLocationId, destinationLocation.id))
    .leftJoin(materials, eq(workOrders.materialId, materials.id))
    .leftJoin(workOrderVolumes, eq(workOrders.id, workOrderVolumes.workOrderId))
    .where(whereConditions)
    .orderBy(...orderBy)
    .limit(limit)
    .offset(offset);
}

export async function countAndSumPurchaseHaulage(
  params: PurchaseHaulageQueryInput,
  client: QueryClient = db,
): Promise<PurchaseHaulageAggregates> {
  const whereConditions = buildPurchaseHaulageConditions(params);

  const [agg] = await client
    .select({
      totalCount: sql<number>`count(*)::int`,
      sumQtyTon: sql<string>`coalesce(sum(${workOrderVolumes.loadingVolumeTons}), 0)::text`,
      sumQtyM3: sql<string>`coalesce(sum(${workOrderVolumes.loadingVolumeM3}), 0)::text`,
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

export const reportingRepository = {
  findPurchaseHaulageRows,
  countAndSumPurchaseHaulage,
};
