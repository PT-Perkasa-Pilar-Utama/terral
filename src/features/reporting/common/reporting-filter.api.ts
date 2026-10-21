import { apiFetchText } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";

export type FilterOptionItem = {
  id: string;
  name: string;
};

export type FilterOptionsResponse = {
  success: boolean;
  data: FilterOptionItem[];
};

export type ReportType =
  | "purchase-haulage"
  | "purchase-material"
  | "sale-haulage"
  | "sale-material"
  | "travel-allowance";

export const reportingFilterApi = {
  async getFilterOptions(
    report: ReportType,
    target: string,
    params: {
      date_from: string;
      date_to: string;
      supplier_id?: string[];
      customer_id?: string[];
      driver_id?: string[];
      origin_id?: string[];
      destination_id?: string[];
      vehicle_category_id?: string[];
      material_id?: string[];
      q?: string;
    },
  ): Promise<ApiResult<FilterOptionsResponse>> {
    const searchParams = new URLSearchParams();
    searchParams.set("target", target);
    searchParams.set("date_from", params.date_from);
    searchParams.set("date_to", params.date_to);

    if (params.q) searchParams.set("q", params.q);

    params.supplier_id?.forEach((id) => searchParams.append("supplier_id", id));
    params.customer_id?.forEach((id) => searchParams.append("customer_id", id));
    params.driver_id?.forEach((id) => searchParams.append("driver_id", id));
    params.origin_id?.forEach((id) => searchParams.append("origin_id", id));
    params.destination_id?.forEach((id) => searchParams.append("destination_id", id));
    params.vehicle_category_id?.forEach((id) => searchParams.append("vehicle_category_id", id));
    params.material_id?.forEach((id) => searchParams.append("material_id", id));

    const res = await apiFetchText(
      `/reporting/${report}/filter-options?${searchParams.toString()}`,
    );
    if (!res.ok) return res;

    try {
      const payload = JSON.parse(res.data);
      return { ok: true, data: payload };
    } catch {
      return {
        ok: false,
        error: { code: "MALFORMED_RESPONSE", message: "Respons filter options tidak valid" },
        status: 200,
      };
    }
  },
};
