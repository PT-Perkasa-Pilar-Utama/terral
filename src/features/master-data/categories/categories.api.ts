import { apiFetch, apiFetchBlob } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type {
  Category,
  CategoryCreate,
  CategoryPatch,
} from "@/modules/master-data/master-data.schema";

// Wait, the backend categories endpoint returns a list like customers. Let's assume standard structure:
export type CategoriesListResponse = {
  success: boolean;
  data: Category[];
  meta: {
    page: number;
    limit: number;
    total: number;
  };
};

export const categoriesApi = {
  async list(params: {
    type?: string;
    page: number;
    limit: number;
    q?: string;
  }): Promise<
    ApiResult<{ data: Category[]; meta: { page: number; limit: number; total: number } }>
  > {
    const searchParams = new URLSearchParams({
      page: String(params.page),
      limit: String(params.limit),
    });
    if (params.type) searchParams.set("type", params.type);
    if (params.q) searchParams.set("q", params.q);

    // Using apiFetch which expects `{ success: true, data: T }` from backend.
    // However, list endpoints in our backend usually return `data` as array and `meta` side by side,
    // or `data` contains both `items` and `meta`. Wait, in the API docs:
    // Response 200: standard collection envelope (data array + meta with page, limit, total).
    // Let's use apiFetch and let it parse. We'll type it correctly.
    const res = await apiFetch<unknown>(`/master-data/categories?${searchParams.toString()}`, {
      method: "GET",
    });

    if (res.ok) {
      // Sometimes our `apiFetch` unwraps the `data` field. If `res.data` is an array, we lost `meta`.
      // Wait, in `customers.api.ts`, they do `apiFetchText` and parse it manually. Let's do that to be safe.
      const { apiFetchText } = await import("@/lib/api-client");
      const textRes = await apiFetchText(`/master-data/categories?${searchParams.toString()}`);
      if (!textRes.ok) return textRes;

      try {
        const payload = JSON.parse(textRes.data);
        return {
          ok: true,
          data: {
            data: payload.data || [],
            meta: payload.meta || {
              page: params.page,
              limit: params.limit,
              total: payload.data?.length || 0,
            },
          },
        };
      } catch {
        return {
          ok: false,
          error: { code: "MALFORMED_RESPONSE", message: "Respons server tidak valid" },
          status: 200,
        };
      }
    }
    return res as unknown as ApiResult<{
      data: Category[];
      meta: { page: number; limit: number; total: number };
    }>;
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

  async downloadTemplate(): Promise<ApiResult<Blob>> {
    return apiFetchBlob("/master-data/categories/template", {
      method: "GET",
    });
  },

  async export(params: { type?: string }): Promise<ApiResult<Blob>> {
    const searchParams = new URLSearchParams();
    if (params.type) searchParams.set("type", params.type);
    const queryString = searchParams.toString() ? `?${searchParams.toString()}` : "";
    return apiFetchBlob(`/master-data/categories/export${queryString}`, {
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
