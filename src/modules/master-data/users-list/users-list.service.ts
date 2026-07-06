import { findUsers } from "../master-data.repository";
import type { UsersListResponse } from "./users-list.schema";
import { roleSchema } from "@terral/shared";

export type UsersListInput = {
  q?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
};

export async function usersListService(input: UsersListInput): Promise<UsersListResponse> {
  const page = input.page ?? 1;
  const limit = input.limit ?? 20;
  const offset = (page - 1) * limit;
  const q = input.q ?? "";
  const isActive = input.isActive !== false; // defaults to true

  const { rows, total } = await findUsers({ q, isActive, limit, offset });

  const mappedRows = rows.map((r) => ({
    id: r.id ?? "",
    name: r.name,
    username: r.username,
    role: roleSchema.parse(r.role),
    is_active: r.isActive,
  }));

  return {
    success: true,
    data: mappedRows,
    meta: {
      page,
      limit,
      total,
    },
  };
}
