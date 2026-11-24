import { apiFetch, apiFetchBlob } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type {
  Customer,
  CustomerCreate,
  CustomerPatch,
} from "@/modules/master-data/master-data.schema";
import type { customersListResponse } from "@/modules/master-data/customers-list/customers-list.schema";

import { customersListResponseSchema } from "@/modules/master-data/customers-list/customers-list.schema";

export const customersApi = {
  async getCustomersRaw(
    page: number = 1,
    limit: number = 20,
    query?: string,
    sortBy?: string,
    sortOrder?: "asc" | "desc",
  ): Promise<ApiResult<{ items: Customer[]; meta: customersListResponse["meta"] }>> {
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
    const res = await apiFetchText(`/master-data/customers?${params.toString()}`);
    if (!res.ok) return res;

    try {
      const payload = JSON.parse(res.data);
      const parsed = customersListResponseSchema.parse(payload);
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

  async createCustomer(data: CustomerCreate): Promise<ApiResult<Customer>> {
    return apiFetch<Customer>("/master-data/customers", {
      method: "POST",
      body: data,
    });
  },

  async updateCustomer(id: string, data: CustomerPatch): Promise<ApiResult<Customer>> {
    return apiFetch<Customer>(`/master-data/customers/${id}`, {
      method: "PATCH",
      body: data,
    });
  },

  async deleteCustomer(id: string): Promise<ApiResult<{ id: string; is_active: boolean }>> {
    return apiFetch<{ id: string; is_active: boolean }>(`/master-data/customers/${id}`, {
      method: "DELETE",
    });
  },

  async bulkDelete(ids: string[]): Promise<ApiResult<unknown>> {
    return apiFetch<unknown>("/master-data/customers/bulk-delete", {
      method: "POST",
      body: { ids },
    });
  },

  async downloadTemplate(): Promise<ApiResult<Blob>> {
    return apiFetchBlob("/master-data/customers/template", {
      method: "GET",
    });
  },

  async importFile(file: File): Promise<ApiResult<{ imported: number }>> {
    const formData = new FormData();
    formData.append("file", file);
    // don't set Content-Type header so the browser sets the multipart boundary automatically
    return apiFetch<{ imported: number }>("/master-data/customers/import", {
      method: "POST",
      body: formData,
    });
  },

  async exportData(): Promise<ApiResult<Blob>> {
    return apiFetchBlob("/master-data/customers/export", {
      method: "GET",
    });
  },

  // Fallback category endpoint
  async getCategories(): Promise<ApiResult<{ id: string; name: string }[]>> {
    return apiFetch<{ id: string; name: string }[]>("/master-data/categories?type=customer", {
      method: "GET",
    });
  },
};
