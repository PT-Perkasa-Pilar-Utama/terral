import { mock } from "bun:test";
import { NextRequest } from "next/server";
import { generateKeyPair, importPKCS8, SignJWT } from "jose";
import { config } from "@/lib/config";
import { signAccessToken, signRefreshToken } from "@/lib/jwt";

// Fixtures shared by the API rate-limit suites. The Redis stub is process-wide
// (mock.module is global in Bun), so it implements every Redis method the app calls,
// not only the ones the limiter uses. Other suites then keep working after it loads.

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

export const mockIncr = mock((key: string): Promise<number> => {
  if (redisState.down) return Promise.reject(new Error("redis unavailable"));
  const count = (redisState.counters.get(key) ?? 0) + 1;
  redisState.counters.set(key, count);
  return Promise.resolve(count);
});
export const mockExpire = mock(
  (_key: string, _seconds: number): Promise<number> => Promise.resolve(1),
);
export const mockTtl = mock(
  (_key: string): Promise<number> => Promise.resolve(RETRY_AFTER_SECONDS),
);
const mockGet = mock((_key: string): Promise<string | null> => Promise.resolve(null));
const mockSet = mock(
  (_key: string, _value: string, ..._options: unknown[]): Promise<string> => Promise.resolve("OK"),
);
const mockSetnx = mock((_key: string, _value: string): Promise<number> => Promise.resolve(1));
const mockDel = mock((_key: string): Promise<number> => Promise.resolve(1));
const mockSmembers = mock((_key: string): Promise<string[]> => Promise.resolve([]));
const mockSrem = mock((_key: string, ..._members: string[]): Promise<number> => Promise.resolve(1));
const mockSend = mock(
  (_command: string, _args: string[]): Promise<unknown> => Promise.resolve(null),
);

mock.module("@/lib/redis", () => ({
  redis: {
    get: mockGet,
    set: mockSet,
    setnx: mockSetnx,
    del: mockDel,
    smembers: mockSmembers,
    srem: mockSrem,
    send: mockSend,
    incr: mockIncr,
    expire: mockExpire,
    ttl: mockTtl,
  },
}));

export function resetRedisState(): void {
  redisState.counters.clear();
  redisState.down = false;
  mockIncr.mockClear();
  mockExpire.mockClear();
  mockTtl.mockClear();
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
