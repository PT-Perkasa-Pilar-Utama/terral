import { db } from "@/db/client";
import { workOrders, workOrderVolumes, vehicles, customers, materials } from "@/db/schema";
import { eq, and, gte, lte, inArray, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { REPORT_PAGE_SIZE } from "../reporting.schema";
import type { SaleMaterialQueryInput } from "../sale-material/sale-material.schema";
import { saleMaterialCascade } from "../reporting-cascade";
import type { QueryClient } from "./types";
import { REPORT_ROW_ORDER } from "./shared";

export type SaleMaterialDbRow = {
  id: string | null;
  orderDate: string;
  deliveryNoteNumber: string;
  plateNumber: string;
  customerName: string | null;
  materialName: string | null;
  unloadingVolumeTons: string | null;
  unloadingVolumeM3: string | null;
};

export type SaleMaterialAggregates = {
  totalCount: number;
  sumQtyTon: string;
  sumQtyM3: string;
};

export type SaleMaterialFilters = Omit<SaleMaterialQueryInput, "page">;

export function buildSaleMaterialConditions(params: SaleMaterialFilters): SQL | undefined {
  const cascaded = saleMaterialCascade(params);
  const conditions: SQL[] = [
    eq(workOrders.status, "done"),
    eq(workOrders.orderType, "trucking_material"),
    gte(workOrders.orderDate, params.date_from),
    lte(workOrders.orderDate, params.date_to),
  ];

  if (cascaded.customer_id) conditions.push(inArray(workOrders.customerId, cascaded.customer_id));
  if (cascaded.vehicle_category_id) {
    conditions.push(inArray(vehicles.vehicleCategoryId, cascaded.vehicle_category_id));
  }
  if (cascaded.material_id) conditions.push(inArray(workOrders.materialId, cascaded.material_id));

  return and(...conditions);
}

function selectSaleMaterialRows(client: QueryClient, whereConditions: SQL | undefined) {
  return client
    .select({
      id: workOrders.id,
      orderDate: workOrders.orderDate,
      deliveryNoteNumber: workOrders.deliveryNoteNumber,
      plateNumber: vehicles.plateNumber,
      customerName: customers.name,
      materialName: materials.name,
      unloadingVolumeTons: workOrderVolumes.unloadingVolumeTons,
      unloadingVolumeM3: workOrderVolumes.unloadingVolumeM3,
    })
    .from(workOrders)
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .leftJoin(customers, eq(workOrders.customerId, customers.id))
    .leftJoin(materials, eq(workOrders.materialId, materials.id))
    .leftJoin(workOrderVolumes, eq(workOrders.id, workOrderVolumes.workOrderId))
    .where(whereConditions)
    .orderBy(...REPORT_ROW_ORDER);
}

export async function findSaleMaterialRows(
  params: SaleMaterialQueryInput,
  client: QueryClient = db,
): Promise<SaleMaterialDbRow[]> {
  const offset = ((params.page ?? 1) - 1) * REPORT_PAGE_SIZE;

  return await selectSaleMaterialRows(client, buildSaleMaterialConditions(params))
    .limit(REPORT_PAGE_SIZE)
    .offset(offset);
}

/** Every matching row, unpaged. Used by the export. */
export async function findAllSaleMaterialRows(
  params: SaleMaterialFilters,
  client: QueryClient = db,
): Promise<SaleMaterialDbRow[]> {
  return await selectSaleMaterialRows(client, buildSaleMaterialConditions(params));
}

export async function countAndSumSaleMaterial(
  params: SaleMaterialFilters,
  client: QueryClient = db,
): Promise<SaleMaterialAggregates> {
  const whereConditions = buildSaleMaterialConditions(params);

  const [agg] = await client
    .select({
      totalCount: sql<number>`count(*)::int`,
      sumQtyTon: sql<string>`coalesce(sum(${workOrderVolumes.unloadingVolumeTons}), 0)::text`,
      sumQtyM3: sql<string>`coalesce(sum(${workOrderVolumes.unloadingVolumeM3}), 0)::text`,
    })
    .from(workOrders)
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .leftJoin(customers, eq(workOrders.customerId, customers.id))
    .leftJoin(materials, eq(workOrders.materialId, materials.id))
    .leftJoin(workOrderVolumes, eq(workOrders.id, workOrderVolumes.workOrderId))
    .where(whereConditions);

  return {
    totalCount: agg?.totalCount ?? 0,
    sumQtyTon: agg?.sumQtyTon ?? "0",
    sumQtyM3: agg?.sumQtyM3 ?? "0",
  };
}
