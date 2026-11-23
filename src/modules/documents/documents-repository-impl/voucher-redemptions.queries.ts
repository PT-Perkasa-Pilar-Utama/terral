import { db } from "@/db/client";
import { vouchers, voucherRedemptions, workOrders, drivers, users } from "@/db/schema";
import { eq, and, or, ilike, gte, lte, count, sum, inArray, desc, sql } from "drizzle-orm";
import { stripDeletedSuffix, tokenizeSearch } from "@/lib/utils";
import type { Tx } from "./voucher-redeem.queries";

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

export async function findGlobalVoucherRedemptions(
  params: {
    q?: string | null;
    dateFrom?: string | null;
    dateTo?: string | null;
    limit: number;
    offset: number;
  },
  tx?: Tx,
): Promise<GlobalRedemptionRow[]> {
  const client = tx ?? db;
  const conditions = [eq(vouchers.status, "redeemed")];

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

  if (params.dateFrom) {
    conditions.push(gte(vouchers.redeemedAt, new Date(`${params.dateFrom}T00:00:00.000Z`)));
  }

  if (params.dateTo) {
    conditions.push(lte(vouchers.redeemedAt, new Date(`${params.dateTo}T23:59:59.999Z`)));
  }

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
    .where(and(...conditions))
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
  params: {
    q?: string | null;
    dateFrom?: string | null;
    dateTo?: string | null;
  },
  tx?: Tx,
): Promise<{ count: number; sum: number }> {
  const client = tx ?? db;
  const conditions = [eq(vouchers.status, "redeemed")];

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

  if (params.dateFrom) {
    conditions.push(gte(vouchers.redeemedAt, new Date(`${params.dateFrom}T00:00:00.000Z`)));
  }

  if (params.dateTo) {
    conditions.push(lte(vouchers.redeemedAt, new Date(`${params.dateTo}T23:59:59.999Z`)));
  }

  const [res] = await client
    .select({
      count: count(),
      sum: sum(vouchers.amount),
    })
    .from(vouchers)
    .innerJoin(workOrders, eq(vouchers.workOrderId, workOrders.id))
    .innerJoin(drivers, eq(sql`coalesce(${vouchers.driverId}, ${workOrders.driverId})`, drivers.id))
    .where(and(...conditions));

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
