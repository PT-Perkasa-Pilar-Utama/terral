import { apiFetch, apiFetchBlob } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type {
  Supplier,
  SupplierCreate,
  SupplierPatch,
} from "@/modules/master-data/master-data.schema";
import type { SuppliersListResponse } from "@/modules/master-data/suppliers-list/suppliers-list.schema";

import { suppliersListResponseSchema } from "@/modules/master-data/suppliers-list/suppliers-list.schema";

export const suppliersApi = {
  async getSuppliersRaw(
    page: number = 1,
    limit: number = 20,
    query?: string,
    sortBy?: string,
    sortOrder?: "asc" | "desc",
  ): Promise<ApiResult<{ items: Supplier[]; meta: SuppliersListResponse["meta"] }>> {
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
    const res = await apiFetchText(`/master-data/suppliers?${params.toString()}`);
    if (!res.ok) return res;

    try {
      const payload = JSON.parse(res.data);
      const parsed = suppliersListResponseSchema.parse(payload);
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

  async createSupplier(data: SupplierCreate): Promise<ApiResult<Supplier>> {
    return apiFetch<Supplier>("/master-data/suppliers", {
      method: "POST",
      body: data,
    });
  },

  async updateSupplier(id: string, data: SupplierPatch): Promise<ApiResult<Supplier>> {
    return apiFetch<Supplier>(`/master-data/suppliers/${id}`, {
      method: "PATCH",
      body: data,
    });
  },

  async deleteSupplier(id: string): Promise<ApiResult<{ id: string; is_active: boolean }>> {
    return apiFetch<{ id: string; is_active: boolean }>(`/master-data/suppliers/${id}`, {
      method: "DELETE",
    });
  },

  async bulkDelete(ids: string[]): Promise<ApiResult<unknown>> {
    return apiFetch<unknown>("/master-data/suppliers/bulk-delete", {
      method: "POST",
      body: { ids },
    });
  },

  async downloadTemplate(): Promise<ApiResult<Blob>> {
    return apiFetchBlob("/master-data/suppliers/template", {
      method: "GET",
    });
  },

  async importFile(file: File): Promise<ApiResult<{ imported: number }>> {
    const formData = new FormData();
    formData.append("file", file);
    return apiFetch<{ imported: number }>("/master-data/suppliers/import", {
      method: "POST",
      body: formData,
    });
  },

  async exportData(): Promise<ApiResult<Blob>> {
    return apiFetchBlob("/master-data/suppliers/export", {
      method: "GET",
    });
  },

  async getCategories(): Promise<ApiResult<{ id: string; name: string }[]>> {
    return apiFetch<{ id: string; name: string }[]>("/master-data/categories?type=supplier", {
      method: "GET",
    });
  },
};
