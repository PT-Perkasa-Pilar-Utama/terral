import { apiFetch } from "@/lib/api-client";

// Shapes below map 1:1 to api-specs/04-documents.md.

export type ScanVoucherResponseData = {
  voucher_id: string;
  type: "primary" | "additional";
  status: "active" | "redeemed";
  driver_name: string;
  vehicle_plate_number: string;
  origin_location_name: string;
  destination_location_name: string;
  printed_at: string;
  amount: number;
};

export type RedeemVoucherResponseData = {
  voucher_id: string;
  status: "redeemed";
  redeemed_at: string;
};

export type VoucherHistoryResponseData = {
  totals: {
    total_redemptions_count: number;
    total_redeemed_amount: number;
  };
  items: Array<{
    id: string;
    work_order_id: string;
    type: "primary" | "additional";
    voucher_number: string;
    issued_at: string;
    status: "active" | "redeemed" | "invalidated";
    redeemed_at: string | null;
    received_by_name: string;
    redeemed_by_name: string;
  }>;
};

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
  params: { page?: number; limit?: number; q?: string } = {},
): Promise<ReturnType<typeof apiFetch<VoucherHistoryResponseData>>> {
  const { page = 1, limit = 20, q } = params;
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (q) query.set("q", q);
  return apiFetch<VoucherHistoryResponseData>(`/documents/voucher-redemptions?${query.toString()}`);
}

export const voucherRedemptionApi = { scanVoucher, redeemVoucher, getHistory };
