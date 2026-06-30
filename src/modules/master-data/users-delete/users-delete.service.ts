import { db } from "@/db/client";
import { findUserById, updateUser } from "../master-data.repository";
import { NotFoundError } from "@/lib/errors";
import { redis } from "@/lib/redis";
import { auditService } from "@/modules/audit/audit.service";
import type { UsersDeleteResponse } from "./users-delete.schema";

export type UsersDeleteServiceInput = {
  id: string;
  actorId: string;
  ipAddress: string | null;
};

export async function usersDeleteService(
  input: UsersDeleteServiceInput,
): Promise<UsersDeleteResponse["data"]> {
  const { id, actorId, ipAddress } = input;

  return await db.transaction(async (tx) => {
    // 1. Find user
    const before = await findUserById(id, tx);
    if (!before) {
      throw new NotFoundError("User tidak ditemukan");
    }

    // 2. Soft delete user and release unique username constraint
    const deletionSuffix = `_deleted_${Date.now()}`;
    const updatedUser = await updateUser(
      id,
      {
        isActive: false,
        username: `${before.username}${deletionSuffix}`,
      },
      tx,
    );

    // 3. Force logout (blacklist refresh JTIs in Redis)
    const jtisKey = `auth:user:${id}:jtis`;
    const jtis = await redis.smembers(jtisKey);
    const ttl = 7 * 24 * 3600; // 7 days fallback TTL

    if (jtis.length > 0) {
      for (const jti of jtis) {
        await redis.set(`auth:blacklist:${jti}`, "1", "EX", ttl);
      }
      await redis.del(jtisKey);
    }

    // 4. Write delete audit log
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "user",
      entityId: id,
      action: "delete",
      beforeState: { id, is_active: before.isActive },
      afterState: null,
      ipAddress,
    });

    // 5. Write force_logout audit log
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "user",
      entityId: id,
      action: "force_logout",
      beforeState: { user_id: id, invalidated_tokens: jtis.length },
      afterState: null,
      ipAddress,
    });

    return {
      id: updatedUser.id ?? "",
      is_active: false as const,
    };
  });
}
