import { db } from "@/db/client";
import {
  workOrders,
  vouchers,
  customers,
  materials,
  locations,
  vehicles,
  drivers,
  workOrderVolumes,
} from "@/db/schema";
import type { WorkOrderRow } from "@/db/schema";
import { eq, and, ne, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { UnprocessableEntityError } from "@/lib/errors";
import { stripDeletedSuffix } from "@/lib/utils";
import type { Tx, QueryClient, NewWorkOrder, WorkOrderDetailRepositoryRow } from "./types";

export async function checkDeliveryNoteNumberExists(
  deliveryNoteNumber: string,
  excludeId?: string,
  tx?: Tx,
): Promise<boolean> {
  const client: QueryClient = tx ?? db;
  if (excludeId) {
    const rows = await client
      .select({ id: workOrders.id })
      .from(workOrders)
      .where(
        and(eq(workOrders.deliveryNoteNumber, deliveryNoteNumber), ne(workOrders.id, excludeId)),
      )
      .limit(1);
    return rows.length > 0;
  }

  const rows = await client
    .select({ id: workOrders.id })
    .from(workOrders)
    .where(eq(workOrders.deliveryNoteNumber, deliveryNoteNumber))
    .limit(1);

  return rows.length > 0;
}

/**
 * Check if a delivery order number already exists in the database.
 */
export async function checkDeliveryOrderNumberExists(
  deliveryOrderNumber: string,
  excludeId?: string,
  tx?: Tx,
): Promise<boolean> {
  const client: QueryClient = tx ?? db;
  if (excludeId) {
    const rows = await client
      .select({ id: workOrders.id })
      .from(workOrders)
      .where(
        and(eq(workOrders.deliveryOrderNumber, deliveryOrderNumber), ne(workOrders.id, excludeId)),
      )
      .limit(1);
    return rows.length > 0;
  }

  const rows = await client
    .select({ id: workOrders.id })
    .from(workOrders)
    .where(eq(workOrders.deliveryOrderNumber, deliveryOrderNumber))
    .limit(1);

  return rows.length > 0;
}

/**
 * Insert a new work order into the database.
 */
export async function insertWorkOrder(
  workOrderInput: NewWorkOrder,
  tx?: Tx,
): Promise<WorkOrderRow> {
  const client: QueryClient = tx ?? db;
  const [row] = await client.insert(workOrders).values(workOrderInput).returning();
  if (!row) {
    throw new UnprocessableEntityError(
      "DATABASE_WRITE_FAILED",
      "Gagal menyimpan Surat Perintah Kerja ke database",
    );
  }
  return row;
}

/**
 * Fetches the complete relation data for a work order detail.
 */
export async function findWorkOrderDetailById(
  workOrderId: string,
  tx?: Tx,
): Promise<WorkOrderDetailRepositoryRow | null> {
  const client: QueryClient = tx ?? db;
  const originLocation = alias(locations, "origin_location");
  const destinationLocation = alias(locations, "destination_location");
  const primaryVoucher = alias(vouchers, "primary_voucher");
  const additionalVoucher = alias(vouchers, "additional_voucher");

  const [row] = await client
    .select({
      id: workOrders.id,
      workOrderNumber: workOrders.workOrderNumber,
      displayNumber: workOrders.displayNumber,
      status: workOrders.status,
      orderDate: workOrders.orderDate,
      orderType: workOrders.orderType,
      deliveryNoteNumber: workOrders.deliveryNoteNumber,
      deliveryOrderNumber: workOrders.deliveryOrderNumber,
      hasTravelAllowance: workOrders.hasTravelAllowance,
      travelAllowanceAmount: workOrders.travelAllowanceAmount,
      createdAt: workOrders.createdAt,
      updatedAt: sql<Date | null>`case when ${workOrders.updatedAt} = ${workOrders.createdAt} then null else ${workOrders.updatedAt} end`,
      completedAt: workOrders.completedAt,
      vehicleType: workOrders.vehicleType,
      customer: {
        id: customers.id,
        code: customers.code,
        name: customers.name,
      },
      material: {
        id: materials.id,
        code: materials.code,
        name: materials.name,
      },
      originLocation: {
        id: originLocation.id,
        name: originLocation.name,
      },
      destinationLocation: {
        id: destinationLocation.id,
        name: destinationLocation.name,
      },
      vehicle: {
        id: vehicles.id,
        plateNumber: vehicles.plateNumber,
      },
      driver: {
        id: drivers.id,
        name: drivers.name,
      },
      primaryVoucher: {
        id: primaryVoucher.id,
        status: primaryVoucher.status,
        reprintCount: primaryVoucher.reprintCount,
        qrToken: primaryVoucher.qrToken,
        issuedAt: primaryVoucher.issuedAt,
        redeemedAt: primaryVoucher.redeemedAt,
      },
      additionalVoucher: {
        id: additionalVoucher.id,
        status: additionalVoucher.status,
        amount: additionalVoucher.amount,
        issuedAt: additionalVoucher.issuedAt,
        redeemedAt: additionalVoucher.redeemedAt,
      },
      volume: {
        completionDate: workOrderVolumes.completionDate,
        volumeUnit: workOrderVolumes.volumeUnit,
        densityTons: workOrderVolumes.densityTons,
        densityM3: workOrderVolumes.densityM3,
        loadingVolumeTons: workOrderVolumes.loadingVolumeTons,
        unloadingVolumeTons: workOrderVolumes.unloadingVolumeTons,
        loadingVolumeM3: workOrderVolumes.loadingVolumeM3,
        unloadingVolumeM3: workOrderVolumes.unloadingVolumeM3,
        volumeDifferenceTons: workOrderVolumes.volumeDifferenceTons,
        volumeDifferenceM3: workOrderVolumes.volumeDifferenceM3,
      },
    })
    .from(workOrders)
    .innerJoin(customers, eq(workOrders.customerId, customers.id))
    .leftJoin(materials, eq(workOrders.materialId, materials.id))
    .innerJoin(originLocation, eq(workOrders.originLocationId, originLocation.id))
    .innerJoin(destinationLocation, eq(workOrders.destinationLocationId, destinationLocation.id))
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .innerJoin(drivers, eq(workOrders.driverId, drivers.id))
    .leftJoin(
      primaryVoucher,
      and(
        eq(workOrders.id, primaryVoucher.workOrderId),
        eq(primaryVoucher.type, "primary"),
        ne(primaryVoucher.status, "invalidated"),
      ),
    )
    .leftJoin(
      additionalVoucher,
      and(
        eq(workOrders.id, additionalVoucher.workOrderId),
        eq(additionalVoucher.type, "additional"),
        ne(additionalVoucher.status, "invalidated"),
      ),
    )
    .leftJoin(workOrderVolumes, eq(workOrders.id, workOrderVolumes.workOrderId))
    .where(eq(workOrders.id, workOrderId))
    .limit(1);

  if (!row) return null;

  return {
    id: row.id ?? "",
    workOrderNumber: row.workOrderNumber ?? "",
    displayNumber: row.displayNumber,
    status: row.status,
    orderDate: row.orderDate ?? "",
    orderType: row.orderType,
    deliveryNoteNumber: row.deliveryNoteNumber ?? "",
    deliveryOrderNumber: row.deliveryOrderNumber,
    hasTravelAllowance: row.hasTravelAllowance ?? false,
    travelAllowanceAmount: row.travelAllowanceAmount ?? "0",
    createdAt: row.createdAt ?? new Date(),
    updatedAt: row.updatedAt,
    completedAt: row.completedAt,
    vehicleType: row.vehicleType,
    customer: {
      id: row.customer.id ?? "",
      code: stripDeletedSuffix(row.customer.code) ?? "",
      name: row.customer.name ?? "",
    },
    material:
      row.material && row.material.id
        ? {
            id: row.material.id,
            code: stripDeletedSuffix(row.material.code) ?? "",
            name: row.material.name ?? "",
          }
        : null,
    originLocation: {
      id: row.originLocation.id ?? "",
      name: stripDeletedSuffix(row.originLocation.name) ?? "",
    },
    destinationLocation: {
      id: row.destinationLocation.id ?? "",
      name: stripDeletedSuffix(row.destinationLocation.name) ?? "",
    },
    vehicle: {
      id: row.vehicle.id ?? "",
      plateNumber: stripDeletedSuffix(row.vehicle.plateNumber) ?? "",
    },
    driver: {
      id: row.driver.id ?? "",
      name: stripDeletedSuffix(row.driver.name) ?? "",
    },

    primaryVoucher:
      row.primaryVoucher && row.primaryVoucher.id
        ? {
            id: row.primaryVoucher.id,
            status: row.primaryVoucher.status ?? "active",
            reprintCount: row.primaryVoucher.reprintCount ?? 0,
            qrToken: row.primaryVoucher.qrToken ?? "",
            issuedAt: row.primaryVoucher.issuedAt,
            redeemedAt: row.primaryVoucher.redeemedAt,
          }
        : null,
    additionalVoucher:
      row.additionalVoucher && row.additionalVoucher.id
        ? {
            id: row.additionalVoucher.id,
            status: row.additionalVoucher.status ?? "active",
            amount: row.additionalVoucher.amount,
            issuedAt: row.additionalVoucher.issuedAt,
            redeemedAt: row.additionalVoucher.redeemedAt,
          }
        : null,
    volume:
      row.volume && row.volume.completionDate
        ? {
            completionDate: row.volume.completionDate,
            volumeUnit: row.volume.volumeUnit,
            densityTons: row.volume.densityTons,
            densityM3: row.volume.densityM3,
            loadingVolumeTons: row.volume.loadingVolumeTons,
            unloadingVolumeTons: row.volume.unloadingVolumeTons,
            loadingVolumeM3: row.volume.loadingVolumeM3,
            unloadingVolumeM3: row.volume.unloadingVolumeM3,
            volumeDifferenceTons: row.volume.volumeDifferenceTons,
            volumeDifferenceM3: row.volume.volumeDifferenceM3,
          }
        : null,
  };
}

/**
 * Update work order fields.
 */
export async function updateWorkOrderFields(
  workOrderId: string,
  fields: Partial<typeof workOrders.$inferInsert>,
  tx?: Tx,
): Promise<void> {
  const client: QueryClient = tx ?? db;
  await client.update(workOrders).set(fields).where(eq(workOrders.id, workOrderId));
}
