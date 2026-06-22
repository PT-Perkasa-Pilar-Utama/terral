import { redis } from "@/lib/redis";
import { verifyRefreshToken } from "@/lib/jwt";
import { auditService } from "@/modules/audit/audit.service";
import { db } from "@/db/client";
import type { LogoutResponse } from "./logout.schema";

export type LogoutServiceInput = {
  refreshToken: string | null;
  actorId: string;
  ipAddress: string | null;
};

export async function logoutService(input: LogoutServiceInput): Promise<LogoutResponse["data"]> {
  let jti: string | null = null;

  if (input.refreshToken) {
    try {
      const claims = await verifyRefreshToken(input.refreshToken);
      const now = Math.floor(Date.now() / 1000);
      const ttl = claims.exp - now;

      if (ttl > 0) {
        jti = claims.jti;
        // Blacklist the refresh token's JTI. The key will expire automatically
        // when the token would have expired anyway.
        await redis.set(`auth:blacklist:${jti}`, "1", "EX", ttl);
      }
    } catch {
      // If token is already invalid/expired, no need to blacklist.
    }
  }

  if (jti) {
    await redis.srem(`auth:user:${input.actorId}:jtis`, jti);
  }

  // Audit logout event if we had a valid jti.
  await db.transaction(async (tx) => {
    await auditService.log(tx, {
      userId: input.actorId,
      module: "auth",
      entityType: "user",
      entityId: input.actorId,
      action: "logout",
      beforeState: jti ? { jti } : null,
      afterState: null,
      ipAddress: input.ipAddress,
    });
  });

  return {
    message: "Berhasil keluar dari sistem",
  };
}
