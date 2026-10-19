import { db } from "@/db/client";
import { workOrders, workOrderVolumes, vehicles, suppliers, materials } from "@/db/schema";
import { eq, and, gte, lte, inArray, sql, asc, desc } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import type { PurchaseMaterialQueryInput } from "../purchase-material/purchase-material.schema";
import type { QueryClient } from "./types";

export type PurchaseMaterialDbRow = {
  id: string | null;
  orderDate: string;
  deliveryOrderNumber: string | null;
  deliveryNoteNumber: string;
  plateNumber: string;
  supplierName: string | null;
  materialName: string | null;
  loadingVolumeTons: string | null;
  loadingVolumeM3: string | null;
};

export type PurchaseMaterialAggregates = {
  totalCount: number;
  sumQtyTon: string;
  sumQtyM3: string;
};

export function buildPurchaseMaterialConditions(
  params: PurchaseMaterialQueryInput,
): SQL | undefined {
  const conditions: SQL[] = [
    eq(workOrders.status, "done"),
    gte(workOrders.orderDate, params.date_from),
    lte(workOrders.orderDate, params.date_to),
  ];

  // Cascading filters: child is only honored when its parent is set
  if (params.supplier_id && params.supplier_id.length > 0) {
    conditions.push(inArray(vehicles.supplierId, params.supplier_id));

    if (params.material_id && params.material_id.length > 0) {
      conditions.push(inArray(workOrders.materialId, params.material_id));
    }
  }

  return and(...conditions);
}

function getPurchaseMaterialSortColumn(sort?: string) {
  switch (sort) {
    case "no_do_bds":
      return workOrders.deliveryOrderNumber;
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

export async function findPurchaseMaterialRows(
  params: PurchaseMaterialQueryInput,
  client: QueryClient = db,
): Promise<PurchaseMaterialDbRow[]> {
  const whereConditions = buildPurchaseMaterialConditions(params);
  const sortCol = getPurchaseMaterialSortColumn(params.sort);
  const direction = params.order === "desc" ? desc(sortCol) : asc(sortCol);
  const orderBy = [direction, asc(workOrders.orderDate), asc(workOrders.id)];

  const page = params.page ?? 1;
  const limit = 10;
  const offset = (page - 1) * limit;

  return await client
    .select({
      id: workOrders.id,
      orderDate: workOrders.orderDate,
      deliveryOrderNumber: workOrders.deliveryOrderNumber,
      deliveryNoteNumber: workOrders.deliveryNoteNumber,
      plateNumber: vehicles.plateNumber,
      supplierName: suppliers.name,
      materialName: materials.name,
      loadingVolumeTons: workOrderVolumes.loadingVolumeTons,
      loadingVolumeM3: workOrderVolumes.loadingVolumeM3,
    })
    .from(workOrders)
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .leftJoin(suppliers, eq(vehicles.supplierId, suppliers.id))
    .leftJoin(materials, eq(workOrders.materialId, materials.id))
    .leftJoin(workOrderVolumes, eq(workOrders.id, workOrderVolumes.workOrderId))
    .where(whereConditions)
    .orderBy(...orderBy)
    .limit(limit)
    .offset(offset);
}

export async function countAndSumPurchaseMaterial(
  params: PurchaseMaterialQueryInput,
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
    .leftJoin(suppliers, eq(vehicles.supplierId, suppliers.id))
    .leftJoin(materials, eq(workOrders.materialId, materials.id))
    .leftJoin(workOrderVolumes, eq(workOrders.id, workOrderVolumes.workOrderId))
    .where(whereConditions);

  return {
    totalCount: agg?.totalCount ?? 0,
    sumQtyTon: agg?.sumQtyTon ?? "0",
    sumQtyM3: agg?.sumQtyM3 ?? "0",
  };
}
