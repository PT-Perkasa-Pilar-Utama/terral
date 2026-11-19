import { NextRequest } from "next/server";
import { generateKeyPair, importPKCS8, SignJWT } from "jose";
import { config } from "@/lib/config";
import { signAccessToken, signRefreshToken } from "@/lib/jwt";
import { redisMock, resetRedisMock } from "@/test-utils/redis-mock";

// Fixtures shared by the API rate-limit suites. @/lib/redis is mocked once,
// globally, in scripts/test-preload.ts — this just configures the shared
// spies with the fixed-window counter behavior these suites need.

export const RETRY_AFTER_SECONDS = 42;
export const CLIENT_IP = "203.0.113.9";
export const PATH = "/api/v1/work-orders";
export const MASTER_DATA_PATH = "/api/v1/master-data/customers";
export const BUCKET_KEY = `rate-limit:api:ip:${CLIENT_IP}`;

// Fixed-window counters behind the mocked Redis client.
export const redisState = {
  counters: new Map<string, number>(),
  down: false,
};

export const mockIncr = redisMock.incr;
export const mockExpire = redisMock.expire;
export const mockTtl = redisMock.ttl;

export function resetRedisState(): void {
  redisState.counters.clear();
  redisState.down = false;
  resetRedisMock();
  mockIncr.mockImplementation((key: string): Promise<number> => {
    if (redisState.down) return Promise.reject(new Error("redis unavailable"));
    const count = (redisState.counters.get(key) ?? 0) + 1;
    redisState.counters.set(key, count);
    return Promise.resolve(count);
  });
  mockTtl.mockImplementation(
    (_key: string): Promise<number> => Promise.resolve(RETRY_AFTER_SECONDS),
  );
}

// A request to an API path. GET is the common case in these suites.
export function apiRequest(
  path: string,
  headers: Record<string, string> = {},
  method = "GET",
): NextRequest {
  return new NextRequest(`https://app.test${path}`, { method, headers });
}

export async function accessTokenFor(userId: string): Promise<string> {
  return signAccessToken({ userId, role: "fieldman_1", jti: `jti-${userId}` });
}

export async function refreshTokenFor(userId: string): Promise<string> {
  return signRefreshToken({ userId, jti: `refresh-jti-${userId}` });
}

// Signed by a key pair the server does not trust.
export async function forgedTokenFor(userId: string): Promise<string> {
  const { privateKey } = await generateKeyPair("RS256");
  return new SignJWT({ role: "super_admin" })
    .setProtectedHeader({ alg: "RS256" })
    .setSubject(userId)
    .setJti("forged-jti")
    .setIssuer("terral")
    .setAudience("terral-web")
    .setIssuedAt()
    .setExpirationTime("60m")
    .sign(privateKey);
}

// Signed by the configured key, but already past its expiry.
export async function expiredTokenFor(userId: string): Promise<string> {
  const pem = Buffer.from(config.JWT_PRIVATE_KEY, "base64").toString("utf8");
  const privateKey = await importPKCS8(pem, "RS256");
  const expiresAt = Math.floor(Date.now() / 1000) - 60;
  return new SignJWT({ role: "fieldman_1" })
    .setProtectedHeader({ alg: "RS256" })
    .setSubject(userId)
    .setJti("expired-jti")
    .setIssuer("terral")
    .setAudience("terral-web")
    .setIssuedAt(expiresAt - 3600)
    .setExpirationTime(expiresAt)
    .sign(privateKey);
}
