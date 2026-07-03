import { db } from "@/db/client";
import { findUserById, findUserByUsername, updateUser } from "../master-data.repository";
import { NotFoundError, ConflictError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { roleSchema } from "@terral/shared";
import type { UserRow } from "@/db/schema";
import type { UsersUpdateRequest, UsersUpdateResponse } from "./users-update.schema";
import { invalidateUserSessions } from "@/lib/user-session";

export type UsersUpdateServiceInput = {
  id: string;
  payload: UsersUpdateRequest;
  actorId: string;
  ipAddress: string | null;
};

export async function usersUpdateService(
  input: UsersUpdateServiceInput,
): Promise<UsersUpdateResponse["data"]> {
  const { id, payload, actorId, ipAddress } = input;

  return await db.transaction(async (tx) => {
    // 1. Find existing user
    const before = await findUserById(id, tx);
    if (!before) {
      throw new NotFoundError("User tidak ditemukan");
    }

    const updatePatch: Partial<Pick<UserRow, "name" | "username" | "role" | "passwordHash">> = {};
    const beforeDiff: Record<string, unknown> = { id };
    const afterDiff: Record<string, unknown> = { id };

    // 2. Diff and validate name
    if (payload.name !== undefined && payload.name !== before.name) {
      updatePatch.name = payload.name;
      beforeDiff.name = before.name;
      afterDiff.name = payload.name;
    }

    // 3. Diff and validate username
    if (payload.username !== undefined && payload.username !== before.username) {
      const existing = await findUserByUsername(payload.username, tx);
      if (existing && existing.id !== id) {
        throw new ConflictError("DUPLICATE_USERNAME", "Username sudah digunakan");
      }
      updatePatch.username = payload.username;
      beforeDiff.username = before.username;
      afterDiff.username = payload.username;
    }

    // 4. Diff and validate role
    if (payload.role !== undefined && payload.role !== before.role) {
      updatePatch.role = payload.role;
      beforeDiff.role = before.role;
      afterDiff.role = payload.role;
    }

    // 5. Hash password (exclude from audit logs) and invalidate sessions
    if (payload.password !== undefined) {
      const passwordHash = await Bun.password.hash(payload.password, {
        algorithm: "bcrypt",
        cost: 12,
      });
      updatePatch.passwordHash = passwordHash;
      // Do not add password/hash to beforeDiff/afterDiff for audit logging
      afterDiff.password_changed = true;

      // Force logout (blacklist refresh JTIs in Redis)
      await invalidateUserSessions(id);
    }

    // If nothing changed, return existing user mapped
    if (Object.keys(updatePatch).length === 0) {
      return {
        id: before.id ?? "",
        name: before.name,
        username: before.username,
        role: roleSchema.parse(before.role),
        is_active: before.isActive,
      };
    }

    // 6. Update user in DB
    const updatedUser = await updateUser(id, updatePatch, tx);
    const parsedRole = roleSchema.parse(updatedUser.role);

    // 7. Audit log changes
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "user",
      entityId: id,
      action: "update",
      beforeState: beforeDiff,
      afterState: afterDiff,
      ipAddress,
    });

    return {
      id: updatedUser.id ?? "",
      name: updatedUser.name,
      username: updatedUser.username,
      role: parsedRole,
      is_active: updatedUser.isActive,
    };
  });
}
