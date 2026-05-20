import { verifyRefreshToken, signAccessToken } from "@/lib/jwt";
import { redis } from "@/lib/redis";
import { authRepository } from "../auth.repository";
import { auditService } from "@/modules/audit/audit.service";
import { db } from "@/db/client";
import { UnauthorizedError, InternalError } from "@/lib/errors";
import { roleSchema } from "@terral/shared";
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

  try {
    const claims = await verifyRefreshToken(input.refreshToken);

    const isBlacklisted = await redis.get(`auth:blacklist:${claims.jti}`);
    if (isBlacklisted) {
      throw new UnauthorizedError(REFRESH_ERROR_MESSAGE);
    }

    const user = await authRepository.findActiveUserById(claims.sub);
    if (!user) {
      throw new UnauthorizedError(REFRESH_ERROR_MESSAGE);
    }

    const userId = user.id;
    if (userId === null) {
      throw new InternalError();
    }

    const accessJti = crypto.randomUUID();
    const parsedRole = roleSchema.parse(user.role);

    const accessToken = await signAccessToken({
      userId,
      role: parsedRole,
      jti: accessJti,
    });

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

    return {
      access_token: accessToken,
      expires_in: ACCESS_TOKEN_EXPIRY_SECONDS,
      user: {
        id: userId,
        name: user.name,
        username: user.username,
        role: parsedRole,
      },
    };
  } catch (err) {
    if (err instanceof UnauthorizedError || err instanceof InternalError) throw err;
    // Any other error (JWT parse failure, etc.) counts as unauthorized
    throw new UnauthorizedError(REFRESH_ERROR_MESSAGE);
  }
}
