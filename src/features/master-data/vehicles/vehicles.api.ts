import { apiFetch, apiFetchBlob } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type {
  Vehicle,
  VehicleCreate,
  VehiclePatch,
  Supplier,
} from "@/modules/master-data/master-data.schema";
import type { vehiclesListResponse } from "@/modules/master-data/vehicles-list/vehicles-list.schema";

import { vehiclesListResponseSchema } from "@/modules/master-data/vehicles-list/vehicles-list.schema";

export const vehiclesApi = {
  async getVehiclesRaw(
    page: number = 1,
    limit: number = 20,
    query?: string,
    sortBy?: string,
    sortOrder?: "asc" | "desc",
    searchColumns?: readonly string[],
  ): Promise<ApiResult<{ items: Vehicle[]; meta: vehiclesListResponse["meta"] }>> {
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

    const { apiFetchText } = await import("@/lib/api-client");
    const res = await apiFetchText(`/master-data/vehicles?${params.toString()}`);
    if (!res.ok) return res;

    try {
      const payload = JSON.parse(res.data);
      const parsed = vehiclesListResponseSchema.parse(payload);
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

  async createVehicle(data: VehicleCreate): Promise<ApiResult<Vehicle>> {
    return apiFetch<Vehicle>("/master-data/vehicles", {
      method: "POST",
      body: data,
    });
  },

  async updateVehicle(id: string, data: VehiclePatch): Promise<ApiResult<Vehicle>> {
    return apiFetch<Vehicle>(`/master-data/vehicles/${id}`, {
      method: "PATCH",
      body: data,
    });
  },

  async deleteVehicle(id: string): Promise<ApiResult<{ id: string; is_active: boolean }>> {
    return apiFetch<{ id: string; is_active: boolean }>(`/master-data/vehicles/${id}`, {
      method: "DELETE",
    });
  },

  async bulkDelete(ids: string[]): Promise<ApiResult<unknown>> {
    return apiFetch<unknown>("/master-data/vehicles/bulk-delete", {
      method: "POST",
      body: { ids },
    });
  },

  async downloadTemplate(): Promise<ApiResult<Blob>> {
    return apiFetchBlob("/master-data/vehicles/template", {
      method: "GET",
    });
  },

  async importFile(file: File): Promise<ApiResult<{ imported: number }>> {
    const formData = new FormData();
    formData.append("file", file);
    return apiFetch<{ imported: number }>("/master-data/vehicles/import", {
      method: "POST",
      body: formData,
    });
  },

  async exportData(): Promise<ApiResult<Blob>> {
    return apiFetchBlob("/master-data/vehicles/export", {
      method: "GET",
    });
  },

  async getCategories(): Promise<ApiResult<{ id: string; name: string }[]>> {
    return apiFetch<{ id: string; name: string }[]>("/master-data/categories?type=vehicle", {
      method: "GET",
    });
  },

  async searchSuppliers(query: string, signal?: AbortSignal): Promise<Supplier[]> {
    const params = new URLSearchParams({ q: query, limit: "50" });
    const res = await apiFetch<Supplier[]>(`/master-data/suppliers?${params.toString()}`, {
      method: "GET",
      ...(signal ? { signal } : {}),
    });
    if (res.ok) {
      return Array.isArray(res.data) ? res.data : [];
    }
    return [];
  },
};
