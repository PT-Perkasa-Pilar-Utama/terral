import { db } from "@/db/client";
import { findUserByUsername, insertUser } from "../master-data.repository";
import { ConflictError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { roleSchema } from "@terral/shared";
import type { UsersCreateRequest, UsersCreateResponse } from "./users-create.schema";

export type UsersCreateServiceInput = {
  payload: UsersCreateRequest;
  actorId: string;
  ipAddress: string | null;
};

export async function usersCreateService(
  input: UsersCreateServiceInput,
): Promise<UsersCreateResponse["data"]> {
  const { payload, actorId, ipAddress } = input;

  return await db.transaction(async (tx) => {
    // 1. Uniqueness check
    const existing = await findUserByUsername(payload.username, tx);
    if (existing) {
      throw new ConflictError("DUPLICATE_USERNAME", "Username sudah digunakan");
    }

    // 2. Hash password
    const passwordHash = await Bun.password.hash(payload.password, {
      algorithm: "bcrypt",
      cost: 12,
    });

    // 3. Insert user
    const newUser = await insertUser(
      {
        name: payload.name,
        username: payload.username,
        passwordHash,
        role: payload.role,
        isActive: true,
      },
      tx,
    );

    const parsedRole = roleSchema.parse(newUser.role);

    const userId = newUser.id ?? "";

    // 4. Audit logging
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "user",
      entityId: userId,
      action: "create",
      beforeState: null,
      afterState: {
        id: userId,
        name: newUser.name,
        username: newUser.username,
        role: parsedRole,
        is_active: newUser.isActive,
      },
      ipAddress,
    });

    return {
      id: userId,
      name: newUser.name,
      username: newUser.username,
      role: parsedRole,
      is_active: newUser.isActive,
    };
  });
}
