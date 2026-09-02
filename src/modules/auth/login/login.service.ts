import { authRepository } from "../auth.repository";
import { signAccessToken, signRefreshToken } from "@/lib/jwt";
import { UnauthorizedError, InternalError } from "@/lib/errors";
import { roleSchema } from "@terral/shared";
import { redis } from "@/lib/redis";
import { invalidateUserSessions } from "@/lib/user-session";
import type { LoginRequest, LoginServiceResult } from "./login.schema";

const AUTH_ERROR_MESSAGE = "Username atau Password Anda Salah";
const ACCESS_TOKEN_EXPIRY_SECONDS = 3600;

export async function loginService(input: LoginRequest): Promise<LoginServiceResult> {
  const user = await authRepository.findActiveUserByUsername(input.username);
  if (!user) {
    throw new UnauthorizedError(AUTH_ERROR_MESSAGE);
  }

  const passwordValid = await Bun.password.verify(input.password, user.passwordHash);
  if (!passwordValid) {
    throw new UnauthorizedError(AUTH_ERROR_MESSAGE);
  }

  // Narrow id: PK column always has a value, but Drizzle infers string | null
  // due to defaultRandom().
  const userId = user.id;
  if (userId === null) {
    throw new InternalError();
  }

  // Must run before the new JTI is saved below, otherwise the sadd EVAL
  // block would blacklist the new device's own session (self-logout).
  await invalidateUserSessions(userId);

  const parsedRole = roleSchema.parse(user.role);

  // Invalidate any existing sessions for this user with "revoked" marker
  // (single-session policy: kicking older session produces SESSION_REVOKED)
  await invalidateUserSessions(userId, "revoked");

  const accessJti = crypto.randomUUID();
  const refreshJti = crypto.randomUUID();

  const [accessToken, refreshToken] = await Promise.all([
    signAccessToken({ userId, role: parsedRole, jti: accessJti }),
    signRefreshToken({ userId, jti: refreshJti }),
  ]);

  // Track refresh token JTI and access token JTI in a Redis set per user (for force-logout)
  await redis.send("EVAL", [
    "redis.call('sadd', KEYS[1], ARGV[1], ARGV[2]); redis.call('expire', KEYS[1], ARGV[3]); return 1",
    "1",
    `auth:user:${userId}:jtis`,
    refreshJti,
    accessJti,
    String(7 * 24 * 3600),
  ]);

  return {
    access_token: accessToken,
    refresh_token: refreshToken,
    expires_in: ACCESS_TOKEN_EXPIRY_SECONDS,
    user: {
      id: userId,
      name: user.name,
      username: user.username,
      role: parsedRole,
    },
  };
}
