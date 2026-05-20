import { db } from "@/db/client";
import {
  vouchers,
  workOrders,
  drivers,
  vehicles,
  locations,
  voucherRedemptions,
} from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type QueryClient = typeof db | Tx;

const VOUCHER_TYPE_PRIMARY = "primary" as const;
const VOUCHER_TYPE_ADDITIONAL = "additional" as const;

type VoucherType = typeof VOUCHER_TYPE_PRIMARY | typeof VOUCHER_TYPE_ADDITIONAL;

const VOUCHER_STATUS_ACTIVE = "active" as const;
const VOUCHER_STATUS_INVALIDATED = "invalidated" as const;
const VOUCHER_STATUS_REDEEMED = "redeemed" as const;

type VoucherStatus =
  | typeof VOUCHER_STATUS_ACTIVE
  | typeof VOUCHER_STATUS_INVALIDATED
  | typeof VOUCHER_STATUS_REDEEMED;

const VALID_VOUCHER_TYPES = new Set<string>([VOUCHER_TYPE_PRIMARY, VOUCHER_TYPE_ADDITIONAL]);
const VALID_VOUCHER_STATUSES = new Set<string>([
  VOUCHER_STATUS_ACTIVE,
  VOUCHER_STATUS_INVALIDATED,
  VOUCHER_STATUS_REDEEMED,
]);

function isVoucherType(value: string): value is VoucherType {
  return VALID_VOUCHER_TYPES.has(value);
}

function isVoucherStatus(value: string): value is VoucherStatus {
  return VALID_VOUCHER_STATUSES.has(value);
}

export type VoucherPrintRow = {
  id: string;
  workOrderId: string;
  type: VoucherType;
  amount: string;
  qrToken: string;
  status: VoucherStatus;
};

export type WorkOrderPrintJoinRow = {
  driverName: string;
  vehiclePlate: string;
  destinationName: string;
};

/**
 * Fetches the requested primary voucher by ID.
 * Restricted to type = "primary" per 04-documents.md spec.
 */
export async function findVoucherForPrint(voucherId: string): Promise<VoucherPrintRow | undefined> {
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
    .where(and(eq(vouchers.id, voucherId), eq(vouchers.type, VOUCHER_TYPE_PRIMARY)))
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
  };
}

/**
 * Fetches the latest issued voucher for the same (workOrderId, type).
 */
export async function findLatestVoucherForPrint(
  workOrderId: string,
  type: VoucherType,
): Promise<VoucherPrintRow | undefined> {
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
  };
}

/**
 * Fetches the work order driver, vehicle, and location details for voucher printing.
 */
export async function findWorkOrderPrintDetails(
  workOrderId: string,
): Promise<WorkOrderPrintJoinRow | undefined> {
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
    return undefined;
  }

  return {
    driverName: row.driverName,
    vehiclePlate: row.vehiclePlate,
    destinationName: row.destinationName,
  };
}

/**
 * Fetches a voucher by ID (accepts both primary and additional vouchers).
 */
export async function findVoucherById(
  tx: Tx | undefined,
  voucherId: string,
): Promise<VoucherPrintRow | undefined> {
  const executor: QueryClient = tx ?? db;
  const [row] = await executor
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
  };
}

/**
 * Updates a voucher's status to redeemed and records the timestamp.
 */
export async function updateVoucherStatusToRedeemed(
  tx: Tx | undefined,
  voucherId: string,
  redeemedAt: Date,
): Promise<void> {
  const executor: QueryClient = tx ?? db;
  await executor
    .update(vouchers)
    .set({
      status: VOUCHER_STATUS_REDEEMED,
      redeemedAt,
    })
    .where(eq(vouchers.id, voucherId));
}

/**
 * Inserts a new voucher redemption log.
 */
export async function insertVoucherRedemption(
  tx: Tx | undefined,
  values: {
    voucherId: string;
    workOrderId: string;
    qrTokenUsed: string;
    redeemedBy: string | null;
    redeemedAt: Date;
    sourceIp: string | null;
  },
): Promise<void> {
  const executor: QueryClient = tx ?? db;
  await executor.insert(voucherRedemptions).values({
    voucherId: values.voucherId,
    workOrderId: values.workOrderId,
    qrTokenUsed: values.qrTokenUsed,
    redeemedBy: values.redeemedBy,
    redeemedAt: values.redeemedAt,
    sourceIp: values.sourceIp,
  });
}

/**
 * Fetches a voucher by ID with a pessimistic FOR UPDATE lock inside a transaction.
 * Used by the redeem service to prevent double-spend races.
 */
export async function findVoucherByIdLocked(
  tx: Tx,
  voucherId: string,
): Promise<VoucherPrintRow | undefined> {
  const [row] = await tx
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
    .for("update");

  if (
    !row ||
    !row.id ||
    !row.workOrderId ||
    !row.type ||
    !row.amount ||
    !row.qrToken ||
    !row.status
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
  };
}
