import { apiFetch, apiFetchBlob, apiFetchText } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type {
  Location,
  LocationCreate,
  LocationPatch,
} from "@/modules/master-data/master-data.schema";
import type { locationsListResponse } from "@/modules/master-data/locations-list/locations-list.schema";

import { locationsListResponseSchema } from "@/modules/master-data/locations-list/locations-list.schema";

export const locationsApi = {
  async getLocationsRaw(
    page: number = 1,
    limit: number = 20,
    query?: string,
    sortBy?: string,
    sortOrder?: "asc" | "desc",
  ): Promise<ApiResult<{ items: Location[]; meta: locationsListResponse["meta"] }>> {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (query) params.set("q", query);
    if (sortBy && sortOrder) {
      params.set("sortBy", sortBy);
      params.set("sortOrder", sortOrder);
    }

    const res = await apiFetchText(`/master-data/locations?${params.toString()}`);
    if (!res.ok) return res;

    try {
      const payload = JSON.parse(res.data);
      const parsed = locationsListResponseSchema.parse(payload);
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

  async createLocation(data: LocationCreate): Promise<ApiResult<Location>> {
    return apiFetch<Location>("/master-data/locations", {
      method: "POST",
      body: data,
    });
  },

  async updateLocation(id: string, data: LocationPatch): Promise<ApiResult<Location>> {
    return apiFetch<Location>(`/master-data/locations/${id}`, {
      method: "PATCH",
      body: data,
    });
  },

  async deleteLocation(id: string): Promise<ApiResult<{ id: string; is_active: boolean }>> {
    return apiFetch<{ id: string; is_active: boolean }>(`/master-data/locations/${id}`, {
      method: "DELETE",
    });
  },

  async bulkDelete(ids: string[]): Promise<ApiResult<unknown>> {
    return apiFetch<unknown>("/master-data/locations/bulk-delete", {
      method: "POST",
      body: { ids },
    });
  },

  async downloadTemplate(): Promise<ApiResult<Blob>> {
    return apiFetchBlob("/master-data/locations/template", {
      method: "GET",
    });
  },

  async importFile(
    file: File,
  ): Promise<ApiResult<{ imported: number; skipped: number; conflicts: string[] }>> {
    const formData = new FormData();
    formData.append("file", file);
    return apiFetch<{ imported: number; skipped: number; conflicts: string[] }>(
      "/master-data/locations/import",
      {
        method: "POST",
        body: formData,
      },
    );
  },

  async exportData(): Promise<ApiResult<Blob>> {
    return apiFetchBlob("/master-data/locations/export", {
      method: "GET",
    });
  },
};
