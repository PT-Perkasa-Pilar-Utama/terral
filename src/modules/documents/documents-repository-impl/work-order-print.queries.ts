import { db } from "@/db/client";
import {
  workOrders,
  vouchers,
  customers,
  materials,
  locations,
  vehicles,
  drivers,
  workOrderAttachments,
} from "@/db/schema";
import { eq, and, ne } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { workOrderStatusSchema, orderTypeSchema, vehicleTypeSchema } from "@terral/shared";
import { stripDeletedSuffix } from "@/lib/utils";

export type WorkOrderPrintRow = {
  id: string;
  workOrderNumber: string;
  displayNumber: string | null;
  status: "ongoing" | "ready_to_process" | "done";
  orderDate: string;
  orderType: "trucking_material" | "trucking_only";
  deliveryNoteNumber: string;
  deliveryOrderNumber: string | null;
  hasTravelAllowance: boolean;
  travelAllowanceAmount: string;
  vehicleType: "internal" | "external";
  customer: { id: string; inisial: string; name: string };
  material: { id: string; code: string; name: string } | null;
  originLocation: { id: string; name: string };
  destinationLocation: { id: string; name: string };
  vehicle: { id: string; plateNumber: string };
  driver: { id: string; name: string };
  additionalVoucher: { id: string; amount: string | null } | null;
};

export type WorkOrderPrintAttachmentRow = {
  id: string;
  category: string;
  originalName: string;
  storedKey: string;
  version: number;
};

export async function getWorkOrderPrintDetail(
  workOrderId: string,
): Promise<WorkOrderPrintRow | null> {
  const originLocation = alias(locations, "origin_location");
  const destinationLocation = alias(locations, "destination_location");
  const additionalVoucher = alias(vouchers, "additional_voucher");

  const [row] = await db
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
      vehicleType: workOrders.vehicleType,
      customer: {
        id: customers.id,
        inisial: customers.inisial,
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
      additionalVoucher: {
        id: additionalVoucher.id,
        amount: additionalVoucher.amount,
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
      additionalVoucher,
      and(
        eq(workOrders.id, additionalVoucher.workOrderId),
        eq(additionalVoucher.type, "additional"),
        ne(additionalVoucher.status, "invalidated"),
      ),
    )
    .where(eq(workOrders.id, workOrderId))
    .limit(1);

  if (!row) return null;

  return {
    id: row.id ?? "",
    workOrderNumber: row.workOrderNumber ?? "",
    displayNumber: row.displayNumber,
    status: workOrderStatusSchema.parse(row.status ?? "ongoing"),
    orderDate: row.orderDate ?? "",
    orderType: orderTypeSchema.parse(row.orderType ?? "trucking_only"),
    deliveryNoteNumber: row.deliveryNoteNumber ?? "",
    deliveryOrderNumber: row.deliveryOrderNumber,
    hasTravelAllowance: row.hasTravelAllowance ?? false,
    travelAllowanceAmount: row.travelAllowanceAmount ?? "0",
    vehicleType: vehicleTypeSchema.parse(row.vehicleType ?? "internal"),
    customer: {
      id: row.customer.id ?? "",
      inisial: row.customer.inisial ?? "",
      name: row.customer.name ?? "",
    },
    material: row.material?.id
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

    additionalVoucher: row.additionalVoucher?.id
      ? { id: row.additionalVoucher.id, amount: row.additionalVoucher.amount }
      : null,
  };
}

export async function getWorkOrderPrintAttachments(
  workOrderId: string,
): Promise<WorkOrderPrintAttachmentRow[]> {
  const rows = await db
    .select({
      id: workOrderAttachments.id,
      category: workOrderAttachments.category,
      originalName: workOrderAttachments.originalName,
      storedKey: workOrderAttachments.storedKey,
      version: workOrderAttachments.version,
    })
    .from(workOrderAttachments)
    .where(
      and(
        eq(workOrderAttachments.workOrderId, workOrderId),
        eq(workOrderAttachments.isCurrent, true),
      ),
    );

  return rows.filter((r): r is WorkOrderPrintAttachmentRow => r.id !== null);
}
