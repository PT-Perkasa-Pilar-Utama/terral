import {
  workOrders,
  workOrderVolumes,
  vehicles,
  customers,
  drivers,
  locations,
  materials,
  categories,
} from "@/db/schema";
import { eq, and, gte, lte, inArray, asc } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { QueryClient } from "../reporting-repository-impl/types";
import type { ReportingExportQuery } from "./export.schema";
import type {
  SaleMaterialExportDbRow,
  SaleHaulageExportDbRow,
  TravelAllowanceExportDbRow,
} from "./export-queries.types";

const originLocation = alias(locations, "origin_location");
const destinationLocation = alias(locations, "destination_location");

export function buildSaleMaterialExportConditions(params: ReportingExportQuery): SQL[] {
  const conditions: SQL[] = [
    eq(workOrders.status, "done"),
    eq(workOrders.orderType, "trucking_material"),
    gte(workOrders.orderDate, params.date_from),
    lte(workOrders.orderDate, params.date_to),
  ];

  if (params.customer_id && params.customer_id.length > 0) {
    conditions.push(inArray(workOrders.customerId, params.customer_id));
    if (params.vehicle_category_id && params.vehicle_category_id.length > 0) {
      conditions.push(inArray(vehicles.vehicleCategoryId, params.vehicle_category_id));
    }
    if (params.material_id && params.material_id.length > 0) {
      conditions.push(inArray(workOrders.materialId, params.material_id));
    }
  }

  return conditions;
}

export async function fetchSaleMaterialExportRows(
  params: ReportingExportQuery,
  client: QueryClient,
): Promise<SaleMaterialExportDbRow[]> {
  const conditions = buildSaleMaterialExportConditions(params);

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
    .innerJoin(customers, eq(workOrders.customerId, customers.id))
    .leftJoin(materials, eq(workOrders.materialId, materials.id))
    .leftJoin(workOrderVolumes, eq(workOrders.id, workOrderVolumes.workOrderId))
    .where(and(...conditions))
    .orderBy(asc(workOrders.orderDate), asc(workOrders.id));
}

export function buildSaleHaulageExportConditions(params: ReportingExportQuery): SQL[] {
  const conditions: SQL[] = [
    eq(workOrders.status, "done"),
    eq(workOrders.orderType, "trucking_only"),
    gte(workOrders.orderDate, params.date_from),
    lte(workOrders.orderDate, params.date_to),
  ];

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

  return conditions;
}

export async function fetchSaleHaulageExportRows(
  params: ReportingExportQuery,
  client: QueryClient,
): Promise<SaleHaulageExportDbRow[]> {
  const conditions = buildSaleHaulageExportConditions(params);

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
    .innerJoin(customers, eq(workOrders.customerId, customers.id))
    .innerJoin(originLocation, eq(workOrders.originLocationId, originLocation.id))
    .innerJoin(destinationLocation, eq(workOrders.destinationLocationId, destinationLocation.id))
    .leftJoin(materials, eq(workOrders.materialId, materials.id))
    .leftJoin(workOrderVolumes, eq(workOrders.id, workOrderVolumes.workOrderId))
    .where(and(...conditions))
    .orderBy(asc(workOrders.orderDate), asc(workOrders.id));
}

export function buildTravelAllowanceExportConditions(params: ReportingExportQuery): SQL[] {
  const conditions: SQL[] = [
    eq(workOrders.status, "done"),
    eq(workOrders.hasTravelAllowance, true),
    gte(workOrders.orderDate, params.date_from),
    lte(workOrders.orderDate, params.date_to),
  ];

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

  return conditions;
}

export async function fetchTravelAllowanceExportRows(
  params: ReportingExportQuery,
  client: QueryClient,
): Promise<TravelAllowanceExportDbRow[]> {
  const conditions = buildTravelAllowanceExportConditions(params);

  return await client
    .select({
      id: workOrders.id,
      orderDate: workOrders.orderDate,
      deliveryNoteNumber: workOrders.deliveryNoteNumber,
      plateNumber: vehicles.plateNumber,
      driverName: drivers.name,
      vehicleCategoryName: categories.name,
      originName: originLocation.name,
      destinationName: destinationLocation.name,
      materialName: materials.name,
      travelAllowanceAmount: workOrders.travelAllowanceAmount,
    })
    .from(workOrders)
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .innerJoin(drivers, eq(workOrders.driverId, drivers.id))
    .leftJoin(categories, eq(vehicles.vehicleCategoryId, categories.id))
    .innerJoin(originLocation, eq(workOrders.originLocationId, originLocation.id))
    .innerJoin(destinationLocation, eq(workOrders.destinationLocationId, destinationLocation.id))
    .leftJoin(materials, eq(workOrders.materialId, materials.id))
    .where(and(...conditions))
    .orderBy(asc(workOrders.orderDate), asc(workOrders.id));
}
