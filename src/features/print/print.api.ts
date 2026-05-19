import { getAccessToken } from "@/lib/api-client";

export const printApi = {
  async getWorkOrderHtml(id: string): Promise<string> {
    const token = getAccessToken();
    const res = await fetch(`/api/v1/documents/work-orders/${id}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error("Gagal memuat dokumen SPK");
    return res.text();
  },

  async getVoucherHtml(id: string): Promise<string> {
    const token = getAccessToken();
    const res = await fetch(`/api/v1/documents/vouchers/${id}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error("Gagal memuat dokumen Voucher");
    return res.text();
  },
};
