import { apiFetch, apiFetchBlob } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type {
  Customer,
  CustomerCreate,
  CustomerPatch,
} from "@/modules/master-data/master-data.schema";
import type { customersListResponse } from "@/modules/master-data/customers-list/customers-list.schema";

export const customersApi = {
  async getCustomers(
    page: number = 1,
    limit: number = 20,
    query?: string,
    sortBy?: string,
    sortOrder?: "asc" | "desc",
  ): Promise<ApiResult<customersListResponse["data"]>> {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (query) params.set("q", query);
    if (sortBy) params.set("sort_by", sortBy);
    if (sortOrder) params.set("sort_order", sortOrder);

    const res = await apiFetch<customersListResponse["data"]>(
      `/master-data/customers?${params.toString()}`,
    );
    // Since the API envelope gives `data` inside `data` property, we need to extract meta too.
    // The apiFetch currently just returns the `data` payload if success=true,
    // but the payload itself contains { data: Customer[], meta: {...} } so we can't just return it.
    // Wait, let's look at apiFetch: it returns `payload.data`.
    // In `customersListResponse`, `data` is `Customer[]`, but there is also `meta`.
    // Actually, `apiFetch` does `return { ok: true, data: payload.data };`.
    // If the server payload is `{ success: true, data: Customer[], meta: Meta }`,
    // `payload.data` is just `Customer[]` and `meta` is dropped!
    // Let's use `apiFetchText` instead, like in `ongoing-list.api.ts` to get both.
    return res;
  },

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
    if (sortBy) params.set("sort_by", sortBy);
    if (sortOrder) params.set("sort_order", sortOrder);

    const { apiFetchText } = await import("@/lib/api-client");
    const res = await apiFetchText(`/master-data/customers?${params.toString()}`);
    if (!res.ok) return res;

    try {
      const payload = JSON.parse(res.data);
      if (payload.success) {
        return {
          ok: true,
          data: {
            items: payload.data as Customer[],
            meta: payload.meta as customersListResponse["meta"],
          },
        };
      }
    } catch {}

    return {
      ok: false,
      error: {
        code: "MALFORMED_RESPONSE",
        message: "Respons server tidak valid",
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
