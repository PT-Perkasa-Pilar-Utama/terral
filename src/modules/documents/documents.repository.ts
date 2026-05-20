import { db } from "@/db/client";
import { vouchers, workOrders, drivers, vehicles, locations } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";

export type VoucherPrintRow = {
  id: string;
  workOrderId: string;
  type: "primary" | "additional";
  amount: string;
  qrToken: string;
  status: "active" | "invalidated" | "redeemed";
};

export type WorkOrderPrintJoinRow = {
  driverName: string;
  vehiclePlate: string;
  destinationName: string;
};

/**
 * Fetches the requested voucher by ID.
 */
export async function findVoucherForPrint(voucherId: string): Promise<VoucherPrintRow | null> {
  const [row] = await db
    .select({
      id: vouchers.id,
      workOrderId: vouchers.workOrderId,
      type: vouchers.type,
      amount: vouchers.amount,
      qrToken: vouchers.qrToken,
      status: vouchers.status,
    })
    .from(vouchers)
    .where(eq(vouchers.id, voucherId))
    .limit(1);

  if (
    !row ||
    !row.id ||
    !row.workOrderId ||
    !row.type ||
    !row.amount ||
    !row.qrToken ||
    !row.status
  ) {
    return null;
  }

  return {
    id: row.id,
    workOrderId: row.workOrderId,
    type: row.type as "primary" | "additional",
    amount: row.amount,
    qrToken: row.qrToken,
    status: row.status as "active" | "invalidated" | "redeemed",
  };
}

/**
 * Fetches the latest issued voucher for the same (workOrderId, type).
 */
export async function findLatestVoucherForPrint(
  workOrderId: string,
  type: "primary" | "additional",
): Promise<VoucherPrintRow | null> {
  const [row] = await db
    .select({
      id: vouchers.id,
      workOrderId: vouchers.workOrderId,
      type: vouchers.type,
      amount: vouchers.amount,
      qrToken: vouchers.qrToken,
      status: vouchers.status,
    })
    .from(vouchers)
    .where(and(eq(vouchers.workOrderId, workOrderId), eq(vouchers.type, type)))
    .orderBy(desc(vouchers.reprintCount), desc(vouchers.issuedAt))
    .limit(1);

  if (
    !row ||
    !row.id ||
    !row.workOrderId ||
    !row.type ||
    !row.amount ||
    !row.qrToken ||
    !row.status
  ) {
    return null;
  }

  return {
    id: row.id,
    workOrderId: row.workOrderId,
    type: row.type as "primary" | "additional",
    amount: row.amount,
    qrToken: row.qrToken,
    status: row.status as "active" | "invalidated" | "redeemed",
  };
}

/**
 * Fetches the work order driver, vehicle, and location details for voucher printing.
 */
export async function findWorkOrderPrintDetails(
  workOrderId: string,
): Promise<WorkOrderPrintJoinRow | null> {
  const [row] = await db
    .select({
      driverName: drivers.name,
      vehiclePlate: vehicles.plateNumber,
      destinationName: locations.name,
    })
    .from(workOrders)
    .innerJoin(drivers, eq(workOrders.driverId, drivers.id))
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .innerJoin(locations, eq(workOrders.destinationLocationId, locations.id))
    .where(eq(workOrders.id, workOrderId))
    .limit(1);

  if (!row || !row.driverName || !row.vehiclePlate || !row.destinationName) {
    return null;
  }

  return {
    driverName: row.driverName,
    vehiclePlate: row.vehiclePlate,
    destinationName: row.destinationName,
  };
}
