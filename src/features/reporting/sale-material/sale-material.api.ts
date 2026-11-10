import { apiFetchBlob, apiFetchText } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type {
  SaleMaterialRow,
  SaleMaterialTotals,
  SaleMaterialResponse,
} from "@/modules/reporting/sale-material/sale-material.schema";

export type { SaleMaterialRow, SaleMaterialTotals, SaleMaterialResponse };

export const saleMaterialApi = {
  async getReport(params: {
    date_from: string;
    date_to: string;
    customer_id?: string[];
    origin_id?: string[];
    destination_id?: string[];
    vehicle_category_id?: string[];
    material_id?: string[];
    page?: number;
  }): Promise<ApiResult<SaleMaterialResponse>> {
    const searchParams = new URLSearchParams();
    searchParams.set("date_from", params.date_from);
    searchParams.set("date_to", params.date_to);
    if (params.page) searchParams.set("page", String(params.page));

    params.customer_id?.forEach((id) => searchParams.append("customer_id", id));
    params.origin_id?.forEach((id) => searchParams.append("origin_id", id));
    params.destination_id?.forEach((id) => searchParams.append("destination_id", id));
    params.vehicle_category_id?.forEach((id) => searchParams.append("vehicle_category_id", id));
    params.material_id?.forEach((id) => searchParams.append("material_id", id));

    const res = await apiFetchText(`/reporting/sale-material?${searchParams.toString()}`);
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
    customer_id?: string[];
    origin_id?: string[];
    destination_id?: string[];
    vehicle_category_id?: string[];
    material_id?: string[];
  }): Promise<ApiResult<Blob>> {
    const searchParams = new URLSearchParams();
    searchParams.set("date_from", params.date_from);
    searchParams.set("date_to", params.date_to);
    params.customer_id?.forEach((id) => searchParams.append("customer_id", id));
    params.origin_id?.forEach((id) => searchParams.append("origin_id", id));
    params.destination_id?.forEach((id) => searchParams.append("destination_id", id));
    params.vehicle_category_id?.forEach((id) => searchParams.append("vehicle_category_id", id));
    params.material_id?.forEach((id) => searchParams.append("material_id", id));

    return apiFetchBlob(`/reporting/sale-material/export?${searchParams.toString()}`, {
      method: "GET",
    });
  },
};
