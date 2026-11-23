import { db } from "@/db/client";
import { vouchers, workOrders, drivers, vehicles, locations } from "@/db/schema";
import { and, eq, aliasedTable, sql } from "drizzle-orm";
import { stripDeletedSuffix } from "@/lib/utils";
import { VOUCHER_STATUS_ACTIVE, isVoucherType, isVoucherStatus } from "./voucher-print.queries";
import type { Tx, QueryClient } from "./voucher-redeem.queries";

const originLocations = aliasedTable(locations, "origin_locations");
const destinationLocations = aliasedTable(locations, "destination_locations");

export type VoucherScanDetails = {
  id: string;
  type: "primary" | "additional";
  status: "active" | "invalidated" | "redeemed";
  amount: string;
  qrToken: string;
  driverName: string;
  vehiclePlate: string;
  originLocationName: string;
  destinationLocationName: string;
  printedAt: Date;
};

const voucherScanDetailsSelect = {
  id: vouchers.id,
  type: vouchers.type,
  status: vouchers.status,
  amount: vouchers.amount,
  qrToken: vouchers.qrToken,
  driverName: drivers.name,
  vehiclePlate: vehicles.plateNumber,
  originLocationName: originLocations.name,
  destinationLocationName: destinationLocations.name,
  printedAt: vouchers.issuedAt,
};

type RawVoucherScanRow = {
  id: string | null;
  type: string | null;
  status: string | null;
  amount: string | null;
  qrToken: string | null;
  driverName: string | null;
  vehiclePlate: string | null;
  originLocationName: string | null;
  destinationLocationName: string | null;
  printedAt: Date | null;
};

function mapVoucherScanRow(row: RawVoucherScanRow | undefined): VoucherScanDetails | undefined {
  if (
    !row ||
    !row.id ||
    !row.type ||
    !row.status ||
    !row.amount ||
    !row.qrToken ||
    !row.driverName ||
    !row.vehiclePlate ||
    !row.originLocationName ||
    !row.destinationLocationName ||
    !row.printedAt
  ) {
    return undefined;
  }

  if (!isVoucherType(row.type) || !isVoucherStatus(row.status)) {
    return undefined;
  }

  return {
    id: row.id,
    type: row.type,
    status: row.status,
    amount: row.amount,
    qrToken: row.qrToken,
    driverName: stripDeletedSuffix(row.driverName),
    vehiclePlate: stripDeletedSuffix(row.vehiclePlate),
    originLocationName: stripDeletedSuffix(row.originLocationName),
    destinationLocationName: stripDeletedSuffix(row.destinationLocationName),
    printedAt: row.printedAt,
  };
}

/**
 * Fetches full voucher scan/lookup preview details for a given voucher ID.
 */
export async function findVoucherScanDetails(
  tx: Tx | undefined,
  voucherId: string,
): Promise<VoucherScanDetails | undefined> {
  const executor: QueryClient = tx ?? db;
  const [row] = await executor
    .select(voucherScanDetailsSelect)
    .from(vouchers)
    .innerJoin(workOrders, eq(vouchers.workOrderId, workOrders.id))
    .innerJoin(drivers, eq(sql`coalesce(${vouchers.driverId}, ${workOrders.driverId})`, drivers.id))
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .innerJoin(originLocations, eq(workOrders.originLocationId, originLocations.id))
    .innerJoin(destinationLocations, eq(workOrders.destinationLocationId, destinationLocations.id))
    .where(eq(vouchers.id, voucherId))
    .limit(1);

  return mapVoucherScanRow(row);
}

/**
 * Fetches active vouchers matching an 8-character UUID prefix (case-insensitive).
 * Caps at 2 rows so callers can detect prefix collisions without scanning all rows.
 */
export async function findActiveVouchersByCodePrefix(
  tx: Tx | undefined,
  code: string,
): Promise<VoucherScanDetails[]> {
  const executor: QueryClient = tx ?? db;
  const rows = await executor
    .select(voucherScanDetailsSelect)
    .from(vouchers)
    .innerJoin(workOrders, eq(vouchers.workOrderId, workOrders.id))
    .innerJoin(drivers, eq(sql`coalesce(${vouchers.driverId}, ${workOrders.driverId})`, drivers.id))
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .innerJoin(originLocations, eq(workOrders.originLocationId, originLocations.id))
    .innerJoin(destinationLocations, eq(workOrders.destinationLocationId, destinationLocations.id))
    .where(
      and(
        sql`left(${vouchers.id}::text, 8) = ${code.toLowerCase()}`,
        eq(vouchers.status, VOUCHER_STATUS_ACTIVE),
      ),
    )
    .limit(2);

  const mapped: VoucherScanDetails[] = [];
  for (const row of rows) {
    const item = mapVoucherScanRow(row);
    if (item) mapped.push(item);
  }
  return mapped;
}
