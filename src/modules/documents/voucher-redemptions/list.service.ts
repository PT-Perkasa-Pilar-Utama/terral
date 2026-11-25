import {
  findGlobalVoucherRedemptions,
  countAndSumGlobalVoucherRedemptions,
  findAdditionalVouchersForWorkOrders,
} from "../documents.repository";
import type { VoucherRedemptionsListRequest } from "./list.schema";
import { resolveVoucherNumber } from "@/lib/voucher-number";

export type ListVoucherRedemptionsResult = {
  totals: {
    total_redemptions_count: number;
    total_redeemed_amount: number;
  };
  items: {
    id: string;
    work_order_id: string;
    type: "primary" | "additional";
    voucher_number: string;
    issued_at: string;
    status: "redeemed";
    redeemed_at: string;
    received_by_name: string;
    redeemed_by_name: string | null;
  }[];
};

export async function listVoucherRedemptionsService(
  params: VoucherRedemptionsListRequest,
): Promise<ListVoucherRedemptionsResult> {
  const { page, limit, q, date_from, date_to, date_field } = params;
  const offset = (page - 1) * limit;

  // 1. Fetch redemptions with pagination
  const rows = await findGlobalVoucherRedemptions({
    q: q ?? null,
    dateFrom: date_from ?? null,
    dateTo: date_to ?? null,
    dateField: date_field,
    limit,
    offset,
  });

  // 2. Fetch totals (count & sum) for filtered set
  const totals = await countAndSumGlobalVoucherRedemptions({
    q: q ?? null,
    dateFrom: date_from ?? null,
    dateTo: date_to ?? null,
    dateField: date_field,
  });

  // 3. Resolve additional voucher number indexes
  const workOrderIds = [...new Set(rows.map((r) => r.workOrderId))];
  const allAdditionalVouchers = await findAdditionalVouchersForWorkOrders(workOrderIds);

  // Group additional vouchers by workOrderId and sort them ascending by issuedAt
  const additionalMap: Record<string, { id: string; issuedAt: Date }[]> = {};
  for (const v of allAdditionalVouchers) {
    if (!additionalMap[v.workOrderId]) {
      additionalMap[v.workOrderId] = [];
    }
    additionalMap[v.workOrderId]?.push(v);
  }

  // Sort each array to be safe (though ordered in query)
  for (const woId of Object.keys(additionalMap)) {
    additionalMap[woId]?.sort((a, b) => a.issuedAt.getTime() - b.issuedAt.getTime());
  }

  // 4. Map rows to response schema format
  const items = rows.map((r) => {
    const voucherNumber = resolveVoucherNumber(r, additionalMap[r.workOrderId] ?? []);

    return {
      id: r.id,
      work_order_id: r.workOrderId,
      type: r.type,
      voucher_number: voucherNumber,
      issued_at: r.issuedAt.toISOString(),
      status: "redeemed" as const,
      redeemed_at: r.redeemedAt ? r.redeemedAt.toISOString() : "",
      received_by_name: r.receivedByName,
      redeemed_by_name: r.redeemedByName,
    };
  });

  return {
    totals: {
      total_redemptions_count: totals.count,
      total_redeemed_amount: totals.sum,
    },
    items,
  };
}
