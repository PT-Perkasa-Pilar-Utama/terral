import { db } from "@/db/client";
import { workOrders, workOrderVolumes, vehicles, customers, materials } from "@/db/schema";
import { eq, and, gte, lte, inArray, sql, asc, desc } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import type { SaleMaterialQueryInput } from "../sale-material/sale-material.schema";
import type { QueryClient } from "./types";

export type SaleMaterialDbRow = {
  id: string | null;
  orderDate: string;
  deliveryNoteNumber: string;
  plateNumber: string;
  customerName: string | null;
  materialName: string | null;
  loadingVolumeTons: string | null;
  loadingVolumeM3: string | null;
};

export type SaleMaterialAggregates = {
  totalCount: number;
  sumQtyTon: string;
  sumQtyM3: string;
};

export function buildSaleMaterialConditions(params: {
  date_from: string;
  date_to: string;
  customer_id?: string[] | undefined;
  vehicle_category_id?: string[] | undefined;
  material_id?: string[] | undefined;
}): SQL | undefined {
  const conditions: SQL[] = [
    eq(workOrders.status, "done"),
    eq(workOrders.orderType, "trucking_material"),
    gte(workOrders.orderDate, params.date_from),
    lte(workOrders.orderDate, params.date_to),
  ];

  // Cascading filters: child is only honored when its parent is set
  // On sale-material, "Nama Pelanggan" (customer_id) gates "Jenis Kendaraan" and "Nama Material"
  if (params.customer_id && params.customer_id.length > 0) {
    conditions.push(inArray(workOrders.customerId, params.customer_id));

    if (params.vehicle_category_id && params.vehicle_category_id.length > 0) {
      conditions.push(inArray(vehicles.vehicleCategoryId, params.vehicle_category_id));
    }

    if (params.material_id && params.material_id.length > 0) {
      conditions.push(inArray(workOrders.materialId, params.material_id));
    }
  }

  return and(...conditions);
}

function getSaleMaterialSortColumn(sort?: string) {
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

export async function findSaleMaterialRows(
  params: SaleMaterialQueryInput,
  client: QueryClient = db,
): Promise<SaleMaterialDbRow[]> {
  const whereConditions = buildSaleMaterialConditions(params);
  const sortCol = getSaleMaterialSortColumn(params.sort);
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
      materialName: materials.name,
      loadingVolumeTons: workOrderVolumes.loadingVolumeTons,
      loadingVolumeM3: workOrderVolumes.loadingVolumeM3,
    })
    .from(workOrders)
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .leftJoin(customers, eq(workOrders.customerId, customers.id))
    .leftJoin(materials, eq(workOrders.materialId, materials.id))
    .leftJoin(workOrderVolumes, eq(workOrders.id, workOrderVolumes.workOrderId))
    .where(whereConditions)
    .orderBy(...orderBy)
    .limit(limit)
    .offset(offset);
}

export async function countAndSumSaleMaterial(
  params: SaleMaterialQueryInput,
  client: QueryClient = db,
): Promise<SaleMaterialAggregates> {
  const whereConditions = buildSaleMaterialConditions(params);

  const [agg] = await client
    .select({
      totalCount: sql<number>`count(*)::int`,
      sumQtyTon: sql<string>`coalesce(sum(${workOrderVolumes.loadingVolumeTons}), 0)::text`,
      sumQtyM3: sql<string>`coalesce(sum(${workOrderVolumes.loadingVolumeM3}), 0)::text`,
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
