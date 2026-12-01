import { apiFetch } from "@/lib/api-client";
import type { VoucherScanResponse } from "@/modules/documents/voucher-scan/scan.schema";
import type { VoucherRedeemResponse } from "@/modules/documents/voucher-redeem/voucher-redeem.schema";
import type { VoucherRedemptionsListResponse } from "@/modules/documents/voucher-redemptions/list.schema";

export type ScanVoucherResponseData = VoucherScanResponse["data"];
export type RedeemVoucherResponseData = VoucherRedeemResponse["data"];
export type VoucherHistoryResponseData = VoucherRedemptionsListResponse["data"];

export async function scanVoucher(
  token: string,
): Promise<ReturnType<typeof apiFetch<ScanVoucherResponseData>>> {
  return apiFetch<ScanVoucherResponseData>(`/documents/vouchers/scan?t=${token}`);
}

export async function redeemVoucher(
  id: string,
  token: string,
): Promise<ReturnType<typeof apiFetch<RedeemVoucherResponseData>>> {
  return apiFetch<RedeemVoucherResponseData>(`/documents/vouchers/${id}/redeem?t=${token}`, {
    method: "POST",
  });
}

export async function getHistory(
  params: {
    page?: number;
    limit?: number;
    q?: string;
    date_from?: string;
    date_to?: string;
    date_field?: "issued_at" | "redeemed_at";
  } = {},
): Promise<ReturnType<typeof apiFetch<VoucherHistoryResponseData>>> {
  const { page = 1, limit = 20, q, date_from, date_to, date_field } = params;
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (q) query.set("q", q);
  if (date_from) query.set("date_from", date_from);
  if (date_to) query.set("date_to", date_to);
  if (date_field) query.set("date_field", date_field);
  return apiFetch<VoucherHistoryResponseData>(`/documents/voucher-redemptions?${query.toString()}`);
}

export const voucherRedemptionApi = { scanVoucher, redeemVoucher, getHistory };
