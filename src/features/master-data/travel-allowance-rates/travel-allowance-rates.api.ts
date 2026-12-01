import { apiFetch, apiFetchBlob, apiFetchText } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type {
  TravelAllowanceRate,
  TravelAllowanceRateCreate,
  TravelAllowanceRatePatch,
} from "@/modules/master-data/master-data.schema";
import type { TravelAllowanceRatesListResponse } from "@/modules/master-data/travel-allowance-rates-list/travel-allowance-rates-list.schema";
import type { Category } from "@/modules/master-data/master-data.schema";

import { travelAllowanceRatesListResponseSchema } from "@/modules/master-data/travel-allowance-rates-list/travel-allowance-rates-list.schema";
import { categoriesListResponseSchema } from "@/modules/master-data/categories-list/categories-list.schema";

export const travelAllowanceRatesApi = {
  async getTravelAllowanceRatesRaw(
    page: number = 1,
    limit: number = 20,
    query?: string,
    searchColumns?: readonly string[],
  ): Promise<
    ApiResult<{ items: TravelAllowanceRate[]; meta: TravelAllowanceRatesListResponse["meta"] }>
  > {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (query) params.set("q", query);
    if (query && searchColumns) {
      for (const column of searchColumns) params.append("searchColumns", column);
    }

    const res = await apiFetchText(`/master-data/travel-allowance-rates?${params.toString()}`);
    if (!res.ok) return res;

    try {
      const payload = JSON.parse(res.data);
      const parsed = travelAllowanceRatesListResponseSchema.parse(payload);
      if (parsed.success) {
        return {
          ok: true,
          data: {
            items: parsed.data,
            meta: parsed.meta,
          },
        };
      }
    } catch {
      return {
        ok: false,
        error: {
          code: "MALFORMED_RESPONSE",
          message: "Respons server tidak valid",
        },
        status: 200,
      };
    }

    return {
      ok: false,
      error: {
        code: "UNKNOWN",
        message: "Respons tidak dikenali",
      },
      status: 200,
    };
  },

  async createTravelAllowanceRate(
    data: TravelAllowanceRateCreate,
  ): Promise<ApiResult<TravelAllowanceRate>> {
    return apiFetch<TravelAllowanceRate>("/master-data/travel-allowance-rates", {
      method: "POST",
      body: data,
    });
  },

  async updateTravelAllowanceRate(
    id: string,
    data: TravelAllowanceRatePatch,
  ): Promise<ApiResult<TravelAllowanceRate>> {
    return apiFetch<TravelAllowanceRate>(`/master-data/travel-allowance-rates/${id}`, {
      method: "PATCH",
      body: data,
    });
  },

  async deleteTravelAllowanceRate(
    id: string,
  ): Promise<ApiResult<{ id: string; is_active: boolean }>> {
    return apiFetch<{ id: string; is_active: boolean }>(
      `/master-data/travel-allowance-rates/${id}`,
      {
        method: "DELETE",
      },
    );
  },

  async getVehicleCategories(): Promise<ApiResult<Category[]>> {
    const res = await apiFetchText("/master-data/categories?type=vehicle&limit=1000");
    if (!res.ok) return res;
    try {
      const payload = JSON.parse(res.data);
      const parsed = categoriesListResponseSchema.parse(payload);
      if (parsed.success) {
        return { ok: true, data: parsed.data };
      }
    } catch {
      return {
        ok: false,
        error: { code: "MALFORMED_RESPONSE", message: "Respons tidak valid" },
        status: 200,
      };
    }
    return {
      ok: false,
      error: { code: "UNKNOWN", message: "Respons tidak dikenali" },
      status: 200,
    };
  },

  async bulkDelete(ids: string[]): Promise<ApiResult<unknown>> {
    return apiFetch<unknown>("/master-data/travel-allowance-rates/bulk-delete", {
      method: "POST",
      body: { ids },
    });
  },

  async downloadTemplate(): Promise<ApiResult<Blob>> {
    return apiFetchBlob("/master-data/travel-allowance-rates/template", {
      method: "GET",
    });
  },

  async importFile(
    file: File,
  ): Promise<ApiResult<{ imported: number; skipped: number; conflicts: string[] }>> {
    const formData = new FormData();
    formData.append("file", file);
    return apiFetch<{ imported: number; skipped: number; conflicts: string[] }>(
      "/master-data/travel-allowance-rates/import",
      {
        method: "POST",
        body: formData,
      },
    );
  },

  async exportData(): Promise<ApiResult<Blob>> {
    return apiFetchBlob("/master-data/travel-allowance-rates/export", {
      method: "GET",
    });
  },
};
