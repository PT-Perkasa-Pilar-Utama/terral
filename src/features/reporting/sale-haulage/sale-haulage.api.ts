import { apiFetchBlob, apiFetchText } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type {
  SaleHaulageRow,
  SaleHaulageTotals,
  SaleHaulageResponse,
  QuantityType,
} from "@/modules/reporting/sale-haulage/sale-haulage.schema";

export type { SaleHaulageRow, SaleHaulageTotals, SaleHaulageResponse };

export const saleHaulageApi = {
  async getReport(params: {
    date_from: string;
    date_to: string;
    customer_id?: string[];
    origin_id?: string[];
    destination_id?: string[];
    vehicle_category_id?: string[];
    quantity_type?: QuantityType;
    page?: number;
  }): Promise<ApiResult<SaleHaulageResponse>> {
    const searchParams = new URLSearchParams();
    searchParams.set("date_from", params.date_from);
    searchParams.set("date_to", params.date_to);
    if (params.page) searchParams.set("page", String(params.page));
    if (params.quantity_type) searchParams.set("quantity_type", params.quantity_type);

    params.customer_id?.forEach((id) => searchParams.append("customer_id", id));
    params.origin_id?.forEach((id) => searchParams.append("origin_id", id));
    params.destination_id?.forEach((id) => searchParams.append("destination_id", id));
    params.vehicle_category_id?.forEach((id) => searchParams.append("vehicle_category_id", id));

    const res = await apiFetchText(`/reporting/sale-haulage?${searchParams.toString()}`);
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
    quantity_type?: QuantityType;
  }): Promise<ApiResult<Blob>> {
    const searchParams = new URLSearchParams();
    searchParams.set("date_from", params.date_from);
    searchParams.set("date_to", params.date_to);
    if (params.quantity_type) searchParams.set("quantity_type", params.quantity_type);
    params.customer_id?.forEach((id) => searchParams.append("customer_id", id));
    params.origin_id?.forEach((id) => searchParams.append("origin_id", id));
    params.destination_id?.forEach((id) => searchParams.append("destination_id", id));
    params.vehicle_category_id?.forEach((id) => searchParams.append("vehicle_category_id", id));

    return apiFetchBlob(`/reporting/sale-haulage/export?${searchParams.toString()}`, {
      method: "GET",
    });
  },
};
