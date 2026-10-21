import { apiFetchBlob, apiFetchText } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type {
  PurchaseMaterialRow,
  PurchaseMaterialTotals,
  PurchaseMaterialResponse,
} from "@/modules/reporting/purchase-material/purchase-material.schema";

export type { PurchaseMaterialRow, PurchaseMaterialTotals, PurchaseMaterialResponse };

export const purchaseMaterialApi = {
  async getReport(params: {
    date_from: string;
    date_to: string;
    supplier_id?: string[];
    origin_id?: string[];
    destination_id?: string[];
    vehicle_category_id?: string[];
    material_id?: string[];
    page?: number;
  }): Promise<ApiResult<PurchaseMaterialResponse>> {
    const searchParams = new URLSearchParams();
    searchParams.set("date_from", params.date_from);
    searchParams.set("date_to", params.date_to);
    if (params.page) searchParams.set("page", String(params.page));

    params.supplier_id?.forEach((id) => searchParams.append("supplier_id", id));
    params.origin_id?.forEach((id) => searchParams.append("origin_id", id));
    params.destination_id?.forEach((id) => searchParams.append("destination_id", id));
    params.vehicle_category_id?.forEach((id) => searchParams.append("vehicle_category_id", id));
    params.material_id?.forEach((id) => searchParams.append("material_id", id));

    const res = await apiFetchText(`/reporting/purchase-material?${searchParams.toString()}`);
    if (!res.ok) return res;

    try {
      const payload = JSON.parse(res.data);
      return { ok: true, data: payload };
    } catch {
      return {
        ok: false,
        error: { code: "MALFORMED_RESPONSE", message: "Respons server tidak valid" },
        status: 200,
      };
    }
  },

  async exportReport(params: {
    date_from: string;
    date_to: string;
    supplier_id?: string[];
    origin_id?: string[];
    destination_id?: string[];
    vehicle_category_id?: string[];
    material_id?: string[];
  }): Promise<ApiResult<Blob>> {
    const searchParams = new URLSearchParams();
    searchParams.set("date_from", params.date_from);
    searchParams.set("date_to", params.date_to);
    params.supplier_id?.forEach((id) => searchParams.append("supplier_id", id));
    params.origin_id?.forEach((id) => searchParams.append("origin_id", id));
    params.destination_id?.forEach((id) => searchParams.append("destination_id", id));
    params.vehicle_category_id?.forEach((id) => searchParams.append("vehicle_category_id", id));
    params.material_id?.forEach((id) => searchParams.append("material_id", id));

    return apiFetchBlob(`/reporting/purchase-material/export?${searchParams.toString()}`, {
      method: "GET",
    });
  },
};
