import { apiFetch, apiFetchBlob } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type {
  Category,
  CategoryCreate,
  CategoryPatch,
} from "@/modules/master-data/master-data.schema";
import { categoriesListResponseSchema } from "@/modules/master-data/categories-list/categories-list.schema";

export const categoriesApi = {
  async list(params?: {
    type?: string | undefined;
    q?: string | undefined;
  }): Promise<
    ApiResult<{ data: Category[]; meta: { page: number; limit: number; total: number } }>
  > {
    const searchParams = new URLSearchParams();
    if (params?.type) searchParams.set("type", params.type);
    if (params?.q) searchParams.set("q", params.q);

    const { apiFetchText } = await import("@/lib/api-client");
    const queryString = searchParams.toString();
    const url = queryString ? `/master-data/categories?${queryString}` : "/master-data/categories";
    const res = await apiFetchText(url);
    if (!res.ok) return res;

    try {
      const parsed = categoriesListResponseSchema.parse(JSON.parse(res.data));
      return {
        ok: true,
        data: {
          data: parsed.data,
          meta: { page: 1, limit: parsed.data.length, total: parsed.data.length },
        },
      };
    } catch {
      return {
        ok: false,
        error: { code: "MALFORMED_RESPONSE", message: "Respons server tidak valid" },
        status: 200,
      };
    }
  },

  async create(data: CategoryCreate): Promise<ApiResult<Category>> {
    return apiFetch<Category>("/master-data/categories", {
      method: "POST",
      body: data,
    });
  },

  async update(id: string, data: CategoryPatch): Promise<ApiResult<Category>> {
    return apiFetch<Category>(`/master-data/categories/${id}`, {
      method: "PATCH",
      body: data,
    });
  },

  async delete(id: string): Promise<ApiResult<{ id: string; is_active: boolean }>> {
    return apiFetch<{ id: string; is_active: boolean }>(`/master-data/categories/${id}`, {
      method: "DELETE",
    });
  },

  async bulkDelete(ids: string[]): Promise<ApiResult<unknown>> {
    return apiFetch<unknown>("/master-data/categories/bulk-delete", {
      method: "POST",
      body: { ids },
    });
  },

  async downloadTemplate(): Promise<ApiResult<Blob>> {
    return apiFetchBlob("/master-data/categories/template", {
      method: "GET",
    });
  },

  async export(): Promise<ApiResult<Blob>> {
    return apiFetchBlob("/master-data/categories/export", {
      method: "GET",
    });
  },

  async import(file: File): Promise<ApiResult<{ imported: number }>> {
    const formData = new FormData();
    formData.append("file", file);
    return apiFetch<{ imported: number }>("/master-data/categories/import", {
      method: "POST",
      body: formData,
    });
  },
};
