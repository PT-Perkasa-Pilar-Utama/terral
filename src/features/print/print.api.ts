import { apiFetchText } from "@/lib/api-client";

export const printApi = {
  async getWorkOrderHtml(id: string): Promise<string> {
    const result = await apiFetchText(`/documents/work-orders/${id}?t=${Date.now()}`, {
      cache: "no-store",
    });
    if (!result.ok) throw new Error(result.error.message);
    return result.data;
  },

  async getVoucherHtml(id: string): Promise<string> {
    const result = await apiFetchText(`/documents/vouchers/${id}?t=${Date.now()}`, {
      cache: "no-store",
    });
    if (!result.ok) throw new Error(result.error.message);
    return result.data;
  },

  async getAdditionalVoucherHtml(id: string): Promise<string> {
    const result = await apiFetchText(`/documents/additional-vouchers/${id}?t=${Date.now()}`, {
      cache: "no-store",
    });
    if (!result.ok) throw new Error(result.error.message);
    return result.data;
  },
};
