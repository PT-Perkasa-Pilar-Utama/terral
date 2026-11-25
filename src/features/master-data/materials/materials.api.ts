import { apiFetch, apiFetchBlob, apiFetchText } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type {
  Material,
  MaterialCreate,
  MaterialPatch,
} from "@/modules/master-data/master-data.schema";
import type { materialsListResponse } from "@/modules/master-data/materials-list/materials-list.schema";

import { materialsListResponseSchema } from "@/modules/master-data/materials-list/materials-list.schema";

export const materialsApi = {
  async getMaterialsRaw(
    page: number = 1,
    limit: number = 20,
    query?: string,
    sortBy?: string,
    sortOrder?: "asc" | "desc",
    searchColumns?: readonly string[],
  ): Promise<ApiResult<{ items: Material[]; meta: materialsListResponse["meta"] }>> {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (query) params.set("q", query);
    if (sortBy && sortOrder) {
      params.set("sortBy", sortBy);
      params.set("sortOrder", sortOrder);
    }
    if (query && searchColumns) {
      for (const column of searchColumns) params.append("searchColumns", column);
    }

    const res = await apiFetchText(`/master-data/materials?${params.toString()}`);
    if (!res.ok) return res;

    try {
      const payload = JSON.parse(res.data);
      const parsed = materialsListResponseSchema.parse(payload);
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

  async createMaterial(data: MaterialCreate): Promise<ApiResult<Material>> {
    return apiFetch<Material>("/master-data/materials", {
      method: "POST",
      body: data,
    });
  },

  async updateMaterial(id: string, data: MaterialPatch): Promise<ApiResult<Material>> {
    return apiFetch<Material>(`/master-data/materials/${id}`, {
      method: "PATCH",
      body: data,
    });
  },

  async deleteMaterial(id: string): Promise<ApiResult<{ id: string; is_active: boolean }>> {
    return apiFetch<{ id: string; is_active: boolean }>(`/master-data/materials/${id}`, {
      method: "DELETE",
    });
  },

  async bulkDelete(ids: string[]): Promise<ApiResult<unknown>> {
    return apiFetch<unknown>("/master-data/materials/bulk-delete", {
      method: "POST",
      body: { ids },
    });
  },

  async downloadTemplate(): Promise<ApiResult<Blob>> {
    return apiFetchBlob("/master-data/materials/template", {
      method: "GET",
    });
  },

  async importFile(
    file: File,
  ): Promise<ApiResult<{ imported: number; skipped: number; conflicts: string[] }>> {
    const formData = new FormData();
    formData.append("file", file);
    return apiFetch<{ imported: number; skipped: number; conflicts: string[] }>(
      "/master-data/materials/import",
      {
        method: "POST",
        body: formData,
      },
    );
  },

  async exportData(): Promise<ApiResult<Blob>> {
    return apiFetchBlob("/master-data/materials/export", {
      method: "GET",
    });
  },

  async getCategories(): Promise<ApiResult<{ id: string; name: string }[]>> {
    return apiFetch<{ id: string; name: string }[]>("/master-data/categories?type=material", {
      method: "GET",
    });
  },
};
