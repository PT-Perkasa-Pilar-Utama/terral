import { db } from "@/db/client";
import { findUserById } from "../master-data.repository";
import { NotFoundError } from "@/lib/errors";
import { redis } from "@/lib/redis";
import { auditService } from "@/modules/audit/audit.service";
import type { UsersForceLogoutResponse } from "./users-force-logout.schema";

export type UsersForceLogoutServiceInput = {
  id: string;
  actorId: string;
  ipAddress: string | null;
};

export async function usersForceLogoutService(
  input: UsersForceLogoutServiceInput,
): Promise<UsersForceLogoutResponse["data"]> {
  const { id, actorId, ipAddress } = input;

  return await db.transaction(async (tx) => {
    // 1. Find user
    const user = await findUserById(id, tx);
    if (!user) {
      throw new NotFoundError("User tidak ditemukan");
    }

    // 2. Fetch active JTIs from Redis
    const jtisKey = `auth:user:${id}:jtis`;
    const jtis = await redis.smembers(jtisKey);
    const ttl = 7 * 24 * 3600; // 7 days fallback TTL

    if (jtis.length > 0) {
      for (const jti of jtis) {
        await redis.set(`auth:blacklist:${jti}`, "1", "EX", ttl);
      }
      await redis.del(jtisKey);
    }

    // 3. Audit log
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
      user_id: id,
      invalidated_tokens: jtis.length,
    };
  });
}
