import { db } from "@/db/client";
import { vouchers, workOrders, drivers, vehicles, locations, users } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { stripDeletedSuffix } from "@/lib/utils";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export const VOUCHER_TYPE_PRIMARY = "primary" as const;
export const VOUCHER_TYPE_ADDITIONAL = "additional" as const;

export type VoucherType = typeof VOUCHER_TYPE_PRIMARY | typeof VOUCHER_TYPE_ADDITIONAL;

export const VOUCHER_STATUS_ACTIVE = "active" as const;
export const VOUCHER_STATUS_INVALIDATED = "invalidated" as const;
export const VOUCHER_STATUS_REDEEMED = "redeemed" as const;

export type VoucherStatus =
  | typeof VOUCHER_STATUS_ACTIVE
  | typeof VOUCHER_STATUS_INVALIDATED
  | typeof VOUCHER_STATUS_REDEEMED;

const VALID_VOUCHER_TYPES = new Set<string>([VOUCHER_TYPE_PRIMARY, VOUCHER_TYPE_ADDITIONAL]);
const VALID_VOUCHER_STATUSES = new Set<string>([
  VOUCHER_STATUS_ACTIVE,
  VOUCHER_STATUS_INVALIDATED,
  VOUCHER_STATUS_REDEEMED,
]);

export function isVoucherType(value: string): value is VoucherType {
  return VALID_VOUCHER_TYPES.has(value);
}

export function isVoucherStatus(value: string): value is VoucherStatus {
  return VALID_VOUCHER_STATUSES.has(value);
}

export type VoucherPrintRow = {
  id: string;
  workOrderId: string;
  type: VoucherType;
  amount: string;
  qrToken: string;
  status: VoucherStatus;
  reprintCount: number;
  issuedAt: Date;
};

export type WorkOrderPrintJoinRow = {
  workOrderNumber: string;
  orderDate: string;
  driverName: string;
  vehiclePlate: string;
  destinationName: string;
};

const voucherPrintColumns = {
  id: vouchers.id,
  workOrderId: vouchers.workOrderId,
  type: vouchers.type,
  amount: vouchers.amount,
  qrToken: vouchers.qrToken,
  status: vouchers.status,
  reprintCount: vouchers.reprintCount,
  issuedAt: vouchers.issuedAt,
};

function mapVoucherRow(row: {
  id: string | null;
  workOrderId: string | null;
  type: string | null;
  amount: string | null;
  qrToken: string | null;
  status: string | null;
  reprintCount: number | null;
  issuedAt: Date | null;
}): VoucherPrintRow | undefined {
  if (
    !row.id ||
    !row.workOrderId ||
    !row.type ||
    !row.amount ||
    !row.qrToken ||
    !row.status ||
    !row.issuedAt
  ) {
    return undefined;
  }
  if (!isVoucherType(row.type) || !isVoucherStatus(row.status)) {
    return undefined;
  }
  return {
    id: row.id,
    workOrderId: row.workOrderId,
    type: row.type,
    amount: row.amount,
    qrToken: row.qrToken,
    status: row.status,
    reprintCount: row.reprintCount ?? 0,
    issuedAt: row.issuedAt,
  };
}

/**
 * Fetches any voucher (primary or additional) by ID for PDF/print resolution.
 */
export async function findAnyVoucherForPrint(
  voucherId: string,
): Promise<VoucherPrintRow | undefined> {
  const [row] = await db
    .select(voucherPrintColumns)
    .from(vouchers)
    .where(eq(vouchers.id, voucherId))
    .limit(1);

  return row ? mapVoucherRow(row) : undefined;
}

/**
 * Fetches the requested primary voucher by ID.
 * Restricted to type = "primary" per 04-documents.md spec.
 */
export async function findVoucherForPrint(voucherId: string): Promise<VoucherPrintRow | undefined> {
  const [row] = await db
    .select(voucherPrintColumns)
    .from(vouchers)
    .where(and(eq(vouchers.id, voucherId), eq(vouchers.type, VOUCHER_TYPE_PRIMARY)))
    .limit(1);

  return row ? mapVoucherRow(row) : undefined;
}

/**
 * Fetches the requested additional voucher by ID.
 * Restricted to type = "additional" per 04-documents.md spec.
 */
export async function findAdditionalVoucherForPrint(
  voucherId: string,
): Promise<VoucherPrintRow | undefined> {
  const [row] = await db
    .select(voucherPrintColumns)
    .from(vouchers)
    .where(and(eq(vouchers.id, voucherId), eq(vouchers.type, VOUCHER_TYPE_ADDITIONAL)))
    .limit(1);

  return row ? mapVoucherRow(row) : undefined;
}

/**
 * Fetches the latest issued voucher for the same (workOrderId, type).
 */
export async function findLatestVoucherForPrint(
  workOrderId: string,
  type: VoucherType,
): Promise<VoucherPrintRow | undefined> {
  const [row] = await db
    .select(voucherPrintColumns)
    .from(vouchers)
    .where(and(eq(vouchers.workOrderId, workOrderId), eq(vouchers.type, type)))
    .orderBy(desc(vouchers.reprintCount), desc(vouchers.issuedAt))
    .limit(1);

  return row ? mapVoucherRow(row) : undefined;
}

/**
 * Fetches the work order number, order date, driver, vehicle, and location details for voucher printing.
 */
export async function findWorkOrderPrintDetails(
  workOrderId: string,
): Promise<WorkOrderPrintJoinRow | undefined> {
  const [row] = await db
    .select({
      workOrderNumber: workOrders.workOrderNumber,
      orderDate: workOrders.orderDate,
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
    return undefined;
  }

  return {
    workOrderNumber: row.workOrderNumber ?? "",
    orderDate: row.orderDate ?? "",
    driverName: stripDeletedSuffix(row.driverName),
    vehiclePlate: stripDeletedSuffix(row.vehiclePlate),
    destinationName: stripDeletedSuffix(row.destinationName),
  };
}

/**
 * Updates a voucher's reprint count.
 */
export async function incrementVoucherReprintCount(
  tx: Tx,
  voucherId: string,
  newCount: number,
): Promise<void> {
  await tx
    .update(vouchers)
    .set({
      reprintCount: newCount,
    })
    .where(eq(vouchers.id, voucherId));
}

/**
 * Fetches user name and username for the "Dicetak oleh" print field.
 */
export async function findPrinterUserInfo(
  userId: string,
): Promise<{ name: string; username: string } | undefined> {
  const [row] = await db
    .select({
      name: users.name,
      username: users.username,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!row || !row.name || !row.username) {
    return undefined;
  }

  return {
    name: row.name,
    username: row.username,
  };
}
