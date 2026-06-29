import { apiFetch, apiFetchText } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { User, UserCreate, UserPatch } from "@/modules/master-data/master-data.schema";
import { usersListResponseSchema } from "@/modules/master-data/users-list/users-list.schema";

export const usersApi = {
  async getUsers(
    page: number = 1,
    limit: number = 10,
    query?: string,
  ): Promise<ApiResult<{ items: User[]; meta: { page: number; limit: number; total: number } }>> {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (query) params.set("q", query);

    const res = await apiFetchText(`/master-data/users?${params.toString()}`);
    if (!res.ok) return res;

    try {
      const parsed = usersListResponseSchema.parse(JSON.parse(res.data));
      return {
        ok: true,
        data: {
          items: parsed.data,
          meta: parsed.meta,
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

  async createUser(data: UserCreate): Promise<ApiResult<User>> {
    return apiFetch<User>("/master-data/users", {
      method: "POST",
      body: data,
    });
  },

  async updateUser(id: string, data: UserPatch): Promise<ApiResult<User>> {
    return apiFetch<User>(`/master-data/users/${id}`, {
      method: "PATCH",
      body: data,
    });
  },

  async deleteUser(id: string): Promise<ApiResult<{ id: string; is_active: boolean }>> {
    return apiFetch<{ id: string; is_active: boolean }>(`/master-data/users/${id}`, {
      method: "DELETE",
    });
  },
};
