import { apiFetch, apiFetchBlob } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { Driver, DriverCreate, DriverPatch } from "@/modules/master-data/master-data.schema";
import type { driversListResponse } from "@/modules/master-data/drivers-list/drivers-list.schema";

import { driversListResponseSchema } from "@/modules/master-data/drivers-list/drivers-list.schema";

export const driversApi = {
  async getDriversRaw(
    page: number = 1,
    limit: number = 20,
    query?: string,
    sortBy?: string,
    sortOrder?: "asc" | "desc",
  ): Promise<ApiResult<{ items: Driver[]; meta: driversListResponse["meta"] }>> {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (query) params.set("q", query);
    if (sortBy && sortOrder) {
      params.set("sortBy", sortBy);
      params.set("sortOrder", sortOrder);
    }

    const { apiFetchText } = await import("@/lib/api-client");
    const res = await apiFetchText(`/master-data/drivers?${params.toString()}`);
    if (!res.ok) return res;

    try {
      const payload = JSON.parse(res.data);
      const parsed = driversListResponseSchema.parse(payload);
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

  async createDriver(data: DriverCreate): Promise<ApiResult<Driver>> {
    return apiFetch<Driver>("/master-data/drivers", {
      method: "POST",
      body: data,
    });
  },

  async updateDriver(id: string, data: DriverPatch): Promise<ApiResult<Driver>> {
    return apiFetch<Driver>(`/master-data/drivers/${id}`, {
      method: "PATCH",
      body: data,
    });
  },

  async deleteDriver(id: string): Promise<ApiResult<{ id: string; is_active: boolean }>> {
    return apiFetch<{ id: string; is_active: boolean }>(`/master-data/drivers/${id}`, {
      method: "DELETE",
    });
  },

  async bulkDelete(ids: string[]): Promise<ApiResult<unknown>> {
    return apiFetch<unknown>("/master-data/drivers/bulk-delete", {
      method: "POST",
      body: { ids },
    });
  },

  async downloadTemplate(): Promise<ApiResult<Blob>> {
    return apiFetchBlob("/master-data/drivers/template", {
      method: "GET",
    });
  },

  async importFile(file: File): Promise<ApiResult<{ imported: number }>> {
    const formData = new FormData();
    formData.append("file", file);
    return apiFetch<{ imported: number }>("/master-data/drivers/import", {
      method: "POST",
      body: formData,
    });
  },

  async exportData(): Promise<ApiResult<Blob>> {
    return apiFetchBlob("/master-data/drivers/export", {
      method: "GET",
    });
  },
};
