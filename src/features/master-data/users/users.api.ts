import { apiFetch, apiFetchText } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { UserRow, UserRole } from "./users-impl/types";

export type UserCreate = {
  name: string;
  username: string;
  password: string;
  role: UserRole;
};

export type UserPatch = Partial<UserCreate>;

type UsersMeta = { page: number; limit: number; total: number };
type UsersListResponse = { items: UserRow[]; meta: UsersMeta };

type RawUsersListPayload = {
  success: boolean;
  data: UserRow[];
  meta: UsersMeta;
};

function isUsersMeta(value: unknown): value is UsersMeta {
  if (typeof value !== "object" || value === null) return false;
  return (
    "page" in value &&
    "limit" in value &&
    "total" in value &&
    typeof value.page === "number" &&
    typeof value.limit === "number" &&
    typeof value.total === "number"
  );
}

function isUserRow(value: unknown): value is UserRow {
  if (typeof value !== "object" || value === null) return false;
  return (
    "id" in value &&
    "name" in value &&
    "username" in value &&
    "role" in value &&
    "is_active" in value &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.username === "string" &&
    typeof value.role === "string" &&
    typeof value.is_active === "boolean"
  );
}

function isRawUsersListPayload(value: unknown): value is RawUsersListPayload {
  if (typeof value !== "object" || value === null) return false;
  return (
    "success" in value &&
    "data" in value &&
    "meta" in value &&
    typeof value.success === "boolean" &&
    Array.isArray(value.data) &&
    value.data.every(isUserRow) &&
    isUsersMeta(value.meta)
  );
}

export const usersApi = {
  async getUsers(
    page: number = 1,
    limit: number = 10,
    query?: string,
  ): Promise<ApiResult<UsersListResponse>> {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (query) params.set("q", query);

    const res = await apiFetchText(`/master-data/users?${params.toString()}`);
    if (!res.ok) return res;

    let parsed: unknown;
    try {
      parsed = JSON.parse(res.data);
    } catch {
      return {
        ok: false,
        error: { code: "MALFORMED_RESPONSE", message: "Respons server tidak valid" },
        status: 200,
      };
    }

    if (isRawUsersListPayload(parsed) && parsed.success) {
      return {
        ok: true,
        data: {
          items: parsed.data,
          meta: parsed.meta,
        },
      };
    }

    return {
      ok: false,
      error: { code: "UNKNOWN", message: "Respons tidak dikenali" },
      status: 200,
    };
  },

  async createUser(data: UserCreate): Promise<ApiResult<UserRow>> {
    return apiFetch<UserRow>("/master-data/users", {
      method: "POST",
      body: data,
    });
  },

  async updateUser(id: string, data: UserPatch): Promise<ApiResult<UserRow>> {
    return apiFetch<UserRow>(`/master-data/users/${id}`, {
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
