import { apiFetch } from "@/lib/api-client";

export const voucherRedemptionApi = {
  scanVoucher: async (token: string) => {
    return apiFetch(`/documents/vouchers/scan?t=${token}`);
  },
  redeemVoucher: async (id: string, token: string) => {
    return apiFetch(`/documents/vouchers/${id}/redeem?t=${token}`, {
      method: "POST",
    });
  },
  getHistory: async (params: { page?: number; limit?: number; q?: string } = {}) => {
    const { page = 1, limit = 20, q } = params;
    const query = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (q) query.set("q", q);
    return apiFetch(`/documents/voucher-redemptions?${query.toString()}`);
  },
};
