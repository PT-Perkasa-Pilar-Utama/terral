import { apiFetch, apiFetchBlob, apiFetchText } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { Material } from "@/modules/master-data/master-data.schema";
import { materialsListResponseSchema } from "@/modules/master-data/materials-list/materials-list.schema";

import type {
  materialsCreateRequest,
  materialsCreateResponse,
} from "@/modules/master-data/materials-create/materials-create.schema";
import type {
  materialsUpdateRequest,
  materialsUpdateResponse,
} from "@/modules/master-data/materials-update/materials-update.schema";
import type { materialsDeleteResponse } from "@/modules/master-data/materials-delete/materials-delete.schema";

// Import response shape per docs/api-specs/07-master-data.md
// (POST /master-data/<resource>/import, Response 201). `conflicts` carries
// rows skipped due to DUPLICATE_IMPORT_DATA so the UI can show which rows
// failed, not just a total. This type isn't in the BE scaffold yet (import
// is listed as not-yet-real in the spec's implementation-status note) —
// defined here to match the documented contract; swap for the BE schema's
// exported type once that endpoint scaffold exists.
export type MaterialsImportResponse = {
  imported: number;
  skipped: number;
  conflicts: unknown[];
};

// Shape of the *contents* of the list response, i.e. everything except the
// outer `success` envelope. apiFetch<T>() unwraps `{ success, data }` and
// returns only `payload.data` as `result.data` — it has no way to carry a
// sibling field like `meta` that sits next to `data`, not inside it (see
// materialsListResponseSchema in materials-list.schema.ts: `data` and `meta`
// are siblings under the same `success` envelope). Using
// apiFetch<materialsListResponse>() here would silently drop `meta`, because
// `materialsListResponse` already bakes in `success` at the top level —
// passing it as T double-wraps the envelope and apiFetch's unwrapping logic
// has nowhere to put `meta`. apiFetchText + materialsListResponseSchema.safeParse
// below reads the raw envelope so both `data` and `meta` survive, validated
// against the real Zod schema rather than a hand-rolled type guard.
type MaterialsListResult = {
  data: Material[];
  meta: { page: number; limit: number; total: number };
};

export const materialsApi = {
  async getMaterials(
    page: number = 1,
    limit: number = 20,
    query?: string,
    sortBy?: string,
    sortOrder?: "asc" | "desc",
  ): Promise<ApiResult<MaterialsListResult>> {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      is_active: "true",
    });
    if (query) params.set("q", query);
    if (sortBy) params.set("sort_by", sortBy);
    if (sortOrder) params.set("sort_order", sortOrder);

    const res = await apiFetchText(`/master-data/materials?${params.toString()}`);
    if (!res.ok) return res;

    let rawPayload: unknown;
    try {
      rawPayload = JSON.parse(res.data);
    } catch {
      return {
        ok: false,
        error: { code: "MALFORMED_RESPONSE", message: "Respons server tidak valid" },
        status: 200,
      };
    }

    const parsed = materialsListResponseSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return {
        ok: false,
        error: { code: "MALFORMED_RESPONSE", message: "Respons server tidak valid" },
        status: 200,
      };
    }
    return { ok: true, data: { data: parsed.data.data, meta: parsed.data.meta } };
  },

  async createMaterial(data: materialsCreateRequest): Promise<ApiResult<materialsCreateResponse>> {
    return apiFetch<materialsCreateResponse>("/master-data/materials", {
      method: "POST",
      body: data,
    });
  },

  async updateMaterial(
    id: string,
    data: materialsUpdateRequest,
  ): Promise<ApiResult<materialsUpdateResponse>> {
    return apiFetch<materialsUpdateResponse>(`/master-data/materials/${id}`, {
      method: "PATCH",
      body: data,
    });
  },

  async deleteMaterial(id: string): Promise<ApiResult<materialsDeleteResponse>> {
    return apiFetch<materialsDeleteResponse>(`/master-data/materials/${id}`, {
      method: "DELETE",
    });
  },

  async downloadTemplate(): Promise<ApiResult<Blob>> {
    return apiFetchBlob("/master-data/materials/template", { method: "GET" });
  },

  async importFile(file: File): Promise<ApiResult<MaterialsImportResponse>> {
    const formData = new FormData();
    formData.append("file", file);
    return apiFetch<MaterialsImportResponse>("/master-data/materials/import", {
      method: "POST",
      body: formData,
    });
  },

  async exportData(): Promise<ApiResult<Blob>> {
    return apiFetchBlob("/master-data/materials/export", { method: "GET" });
  },

  async getCategories(): Promise<ApiResult<{ id: string; name: string }[]>> {
    return apiFetch<{ id: string; name: string }[]>("/master-data/categories?type=material", {
      method: "GET",
    });
  },
};
