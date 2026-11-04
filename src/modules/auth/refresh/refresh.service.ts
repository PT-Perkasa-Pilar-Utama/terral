import { verifyRefreshToken, signAccessToken } from "@/lib/jwt";
import { redis } from "@/lib/redis";
import { authRepository } from "../auth.repository";
import { auditService } from "@/modules/audit/audit.service";
import { db } from "@/db/client";
import { UnauthorizedError, SessionRevokedError, InternalError } from "@/lib/errors";
import { roleSchema } from "@terral/shared";
import { logger } from "@/lib/logger";
import type { RefreshResponse } from "./refresh.schema";

const REFRESH_ERROR_MESSAGE = "Sesi tidak valid atau sudah berakhir";
const ACCESS_TOKEN_EXPIRY_SECONDS = 3600;

export type RefreshServiceInput = {
  refreshToken: string | null;
  ipAddress: string | null;
};

export async function refreshService(input: RefreshServiceInput): Promise<RefreshResponse["data"]> {
  if (!input.refreshToken) {
    throw new UnauthorizedError(REFRESH_ERROR_MESSAGE);
  }

  let userId: string;
  let parsedRole: ReturnType<typeof roleSchema.parse>;
  let accessJti: string;
  let accessToken: string;
  let userName: string;
  let userUsername: string;
  try {
    const claims = await verifyRefreshToken(input.refreshToken);

    const blacklistReason = await redis
      .get(`auth:blacklist:${claims.jti}`)
      .catch((err: unknown) => {
        logger.warn({ err }, "Redis session-revocation check failed. Failing open.");
        return null;
      });
    if (blacklistReason === "revoked") {
      throw new SessionRevokedError(
        "Sesi Anda telah berakhir karena akun telah login di perangkat lain",
      );
    }
    if (blacklistReason) {
      throw new UnauthorizedError(REFRESH_ERROR_MESSAGE);
    }

    const user = await authRepository.findActiveUserById(claims.sub);
    if (!user) {
      throw new UnauthorizedError(REFRESH_ERROR_MESSAGE);
    }

    if (user.id === null) {
      throw new InternalError();
    }

    userId = user.id;
    parsedRole = roleSchema.parse(user.role);
    accessJti = crypto.randomUUID();
    userName = user.name;
    userUsername = user.username;

    accessToken = await signAccessToken({ userId, role: parsedRole, jti: accessJti });

    // Track the new access token JTI in the user's JTI set
    await redis.send("EVAL", [
      "redis.call('sadd', KEYS[1], ARGV[1]); redis.call('expire', KEYS[1], ARGV[2]); return 1",
      "1",
      `auth:user:${userId}:jtis`,
      accessJti,
      String(7 * 24 * 3600),
    ]);
  } catch (err) {
    if (
      err instanceof UnauthorizedError ||
      err instanceof SessionRevokedError ||
      err instanceof InternalError
    ) {
      throw err;
    }
    throw new UnauthorizedError(REFRESH_ERROR_MESSAGE);
  }

  try {
    await db.transaction(async (tx) => {
      await auditService.log(tx, {
        userId,
        module: "auth",
        entityType: "user",
        entityId: userId,
        action: "refresh",
        beforeState: null,
        afterState: { access_jti: accessJti },
        ipAddress: input.ipAddress,
      });
    });
  } catch (auditErr) {
    logger.warn({ err: auditErr }, "audit log failed during token refresh (non-fatal)");
  }

  return {
    access_token: accessToken,
    expires_in: ACCESS_TOKEN_EXPIRY_SECONDS,
    user: {
      id: userId,
      name: userName,
      username: userUsername,
      role: parsedRole,
    },
  };
}
