import {
  workOrders,
  workOrderVolumes,
  vehicles,
  suppliers,
  locations,
  materials,
} from "@/db/schema";
import { eq, and, gte, lte, inArray, asc } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { QueryClient } from "../reporting-repository-impl/types";
import type { ReportingExportQuery } from "./export.schema";
import type {
  PurchaseHaulageExportDbRow,
  PurchaseMaterialExportDbRow,
} from "./export-queries.types";

const originLocation = alias(locations, "origin_location");
const destinationLocation = alias(locations, "destination_location");

export function buildPurchaseHaulageExportConditions(params: ReportingExportQuery): SQL[] {
  const conditions: SQL[] = [
    eq(workOrders.status, "done"),
    eq(workOrders.vehicleType, "external"),
    gte(workOrders.orderDate, params.date_from),
    lte(workOrders.orderDate, params.date_to),
  ];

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

  return conditions;
}

export async function fetchPurchaseHaulageExportRows(
  params: ReportingExportQuery,
  client: QueryClient,
): Promise<PurchaseHaulageExportDbRow[]> {
  const conditions = buildPurchaseHaulageExportConditions(params);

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
    .where(and(...conditions))
    .orderBy(asc(workOrders.orderDate), asc(workOrders.id));
}

export function buildPurchaseMaterialExportConditions(params: ReportingExportQuery): SQL[] {
  const conditions: SQL[] = [
    eq(workOrders.status, "done"),
    eq(workOrders.orderType, "trucking_material"),
    gte(workOrders.orderDate, params.date_from),
    lte(workOrders.orderDate, params.date_to),
  ];

  if (params.origin_id && params.origin_id.length > 0) {
    conditions.push(inArray(workOrders.originLocationId, params.origin_id));
    if (params.material_id && params.material_id.length > 0) {
      conditions.push(inArray(workOrders.materialId, params.material_id));
    }
  }

  return conditions;
}

export async function fetchPurchaseMaterialExportRows(
  params: ReportingExportQuery,
  client: QueryClient,
): Promise<PurchaseMaterialExportDbRow[]> {
  const conditions = buildPurchaseMaterialExportConditions(params);

  return await client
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
    .innerJoin(originLocation, eq(workOrders.originLocationId, originLocation.id))
    .leftJoin(materials, eq(workOrders.materialId, materials.id))
    .leftJoin(workOrderVolumes, eq(workOrders.id, workOrderVolumes.workOrderId))
    .where(and(...conditions))
    .orderBy(asc(workOrders.orderDate), asc(workOrders.id));
}
