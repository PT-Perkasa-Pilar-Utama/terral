import { db } from "@/db/client";
import { vouchers, voucherRedemptions, workOrders, drivers, users } from "@/db/schema";
import type { SQL } from "drizzle-orm";
import { eq, and, or, ilike, gte, lte, count, sum, inArray, desc, sql } from "drizzle-orm";
import { stripDeletedSuffix, tokenizeSearch } from "@/lib/utils";
import type { Tx } from "./voucher-redeem.queries";

export type VoucherRedemptionDateField = "issued_at" | "redeemed_at";

const UTC_DAY_START_SUFFIX = "T00:00:00.000Z";
const UTC_DAY_END_SUFFIX = "T23:59:59.999Z";

export type GlobalVoucherRedemptionFilterParams = {
  q?: string | null | undefined;
  dateFrom?: string | null | undefined;
  dateTo?: string | null | undefined;
  dateField?: VoucherRedemptionDateField | null | undefined;
};

export type GlobalRedemptionRow = {
  id: string;
  workOrderId: string;
  type: "primary" | "additional";
  amount: string;
  status: "active" | "invalidated" | "redeemed";
  issuedAt: Date;
  redeemedAt: Date | null;
  workOrderNumber: string;
  receivedByName: string;
  redeemedByName: string | null;
};

/**
 * Build the shared WHERE clause for `findGlobalVoucherRedemptions` and
 * `countAndSumGlobalVoucherRedemptions` so list rows and aggregate totals never drift.
 */
export function buildGlobalVoucherRedemptionWhere(
  params: GlobalVoucherRedemptionFilterParams,
): SQL {
  const conditions: SQL[] = [eq(vouchers.status, "redeemed")];

  if (params.q) {
    const strippedQ = params.q.replace(/^(VCH|V)-/i, "");
    const tokens = tokenizeSearch(strippedQ);
    if (tokens.length > 0) {
      const tokenCond = and(
        ...tokens.map((t) =>
          or(ilike(workOrders.workOrderNumber, `%${t}%`), ilike(drivers.name, `%${t}%`)),
        ),
      );
      if (tokenCond) {
        conditions.push(tokenCond);
      }
    }
  }

  const dateColumn = params.dateField === "issued_at" ? vouchers.issuedAt : vouchers.redeemedAt;

  if (params.dateFrom) {
    conditions.push(gte(dateColumn, new Date(`${params.dateFrom}${UTC_DAY_START_SUFFIX}`)));
  }

  if (params.dateTo) {
    conditions.push(lte(dateColumn, new Date(`${params.dateTo}${UTC_DAY_END_SUFFIX}`)));
  }

  return and(...conditions) ?? eq(vouchers.status, "redeemed");
}

export async function findGlobalVoucherRedemptions(
  params: GlobalVoucherRedemptionFilterParams & {
    limit: number;
    offset: number;
  },
  tx?: Tx,
): Promise<GlobalRedemptionRow[]> {
  const client = tx ?? db;
  const whereClause = buildGlobalVoucherRedemptionWhere(params);

  const rows = await client
    .select({
      id: vouchers.id,
      workOrderId: vouchers.workOrderId,
      type: vouchers.type,
      amount: vouchers.amount,
      status: vouchers.status,
      issuedAt: vouchers.issuedAt,
      redeemedAt: vouchers.redeemedAt,
      workOrderNumber: workOrders.workOrderNumber,
      receivedByName: drivers.name,
      redeemedByName: users.name,
    })
    .from(vouchers)
    .innerJoin(workOrders, eq(vouchers.workOrderId, workOrders.id))
    .innerJoin(drivers, eq(sql`coalesce(${vouchers.driverId}, ${workOrders.driverId})`, drivers.id))
    .leftJoin(voucherRedemptions, eq(voucherRedemptions.voucherId, vouchers.id))
    .leftJoin(users, eq(voucherRedemptions.redeemedBy, users.id))
    .where(whereClause)
    .orderBy(desc(vouchers.redeemedAt))
    .limit(params.limit)
    .offset(params.offset);

  return rows.map((r) => ({
    id: r.id,
    workOrderId: r.workOrderId,
    type: r.type,
    amount: r.amount,
    status: r.status,
    issuedAt: r.issuedAt,
    redeemedAt: r.redeemedAt,
    workOrderNumber: r.workOrderNumber,
    receivedByName: stripDeletedSuffix(r.receivedByName) ?? "",
    redeemedByName: r.redeemedByName,
  })) as GlobalRedemptionRow[];
}

export async function countAndSumGlobalVoucherRedemptions(
  params: GlobalVoucherRedemptionFilterParams,
  tx?: Tx,
): Promise<{ count: number; sum: number }> {
  const client = tx ?? db;
  const whereClause = buildGlobalVoucherRedemptionWhere(params);

  const [res] = await client
    .select({
      count: count(),
      sum: sum(vouchers.amount),
    })
    .from(vouchers)
    .innerJoin(workOrders, eq(vouchers.workOrderId, workOrders.id))
    .innerJoin(drivers, eq(sql`coalesce(${vouchers.driverId}, ${workOrders.driverId})`, drivers.id))
    .where(whereClause);

  return {
    count: res?.count ?? 0,
    sum: res?.sum ? Math.round(parseFloat(res.sum)) : 0,
  };
}

export async function findAdditionalVouchersForWorkOrders(
  workOrderIds: string[],
  tx?: Tx,
): Promise<{ id: string; workOrderId: string; issuedAt: Date }[]> {
  if (workOrderIds.length === 0) return [];
  const client = tx ?? db;
  const rows = await client
    .select({
      id: vouchers.id,
      workOrderId: vouchers.workOrderId,
      issuedAt: vouchers.issuedAt,
    })
    .from(vouchers)
    .where(and(eq(vouchers.type, "additional"), inArray(vouchers.workOrderId, workOrderIds)))
    .orderBy(vouchers.issuedAt);

  return rows.map((r) => {
    if (r.id === null) {
      throw new Error("Voucher ID cannot be null");
    }
    return {
      id: r.id,
      workOrderId: r.workOrderId,
      issuedAt: r.issuedAt,
    };
  });
}
