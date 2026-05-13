import { SignJWT, jwtVerify, importPKCS8, importSPKI } from "jose";
import type { KeyLike } from "jose";
import { config } from "./config";
import type { Role } from "@terral/shared";
import { roleSchema } from "@terral/shared";

// JWT helpers for the access and refresh tokens. RS256-signed; the private key
// lives only on the app machine and the public key ships in the container
// (technical-specs §9.2). Both tokens are minted/verified through this
// module so the iss/aud/alg invariants live in one place.

const ALG = "RS256" as const;
const ISSUER = "terral" as const;
const ACCESS_AUDIENCE = "terral-web" as const;
const REFRESH_AUDIENCE = "terral-refresh" as const;

let cachedPrivateKey: KeyLike | null = null;
let cachedPublicKey: KeyLike | null = null;

function decodeBase64Pem(value: string): string {
  return Buffer.from(value, "base64").toString("utf8");
}

async function getPrivateKey(): Promise<KeyLike> {
  if (cachedPrivateKey !== null) return cachedPrivateKey;
  cachedPrivateKey = await importPKCS8(decodeBase64Pem(config.JWT_PRIVATE_KEY), ALG);
  return cachedPrivateKey;
}

async function getPublicKey(): Promise<KeyLike> {
  if (cachedPublicKey !== null) return cachedPublicKey;
  cachedPublicKey = await importSPKI(decodeBase64Pem(config.JWT_PUBLIC_KEY), ALG);
  return cachedPublicKey;
}

// Reset the cached keys. Tests use this between cases so a fresh key pair can
// be installed via the env mock.
export function resetJwtKeyCache(): void {
  cachedPrivateKey = null;
  cachedPublicKey = null;
}

export type AccessTokenClaims = {
  sub: string;
  role: Role;
  jti: string;
  iat: number;
  exp: number;
  iss: typeof ISSUER;
  aud: typeof ACCESS_AUDIENCE;
};

export type RefreshTokenClaims = {
  sub: string;
  jti: string;
  iat: number;
  exp: number;
  iss: typeof ISSUER;
  aud: typeof REFRESH_AUDIENCE;
};

export type SignAccessTokenInput = {
  userId: string;
  role: Role;
  jti: string;
};

export type SignRefreshTokenInput = {
  userId: string;
  jti: string;
};

export async function signAccessToken(input: SignAccessTokenInput): Promise<string> {
  const key = await getPrivateKey();
  return new SignJWT({ role: input.role })
    .setProtectedHeader({ alg: ALG })
    .setSubject(input.userId)
    .setJti(input.jti)
    .setIssuedAt()
    .setExpirationTime(config.JWT_ACCESS_EXPIRY)
    .setIssuer(ISSUER)
    .setAudience(ACCESS_AUDIENCE)
    .sign(key);
}

export async function signRefreshToken(input: SignRefreshTokenInput): Promise<string> {
  const key = await getPrivateKey();
  return new SignJWT({})
    .setProtectedHeader({ alg: ALG })
    .setSubject(input.userId)
    .setJti(input.jti)
    .setIssuedAt()
    .setExpirationTime(config.JWT_REFRESH_EXPIRY)
    .setIssuer(ISSUER)
    .setAudience(REFRESH_AUDIENCE)
    .sign(key);
}

export async function verifyAccessToken(token: string): Promise<AccessTokenClaims> {
  const key = await getPublicKey();
  const { payload } = await jwtVerify(token, key, {
    issuer: ISSUER,
    audience: ACCESS_AUDIENCE,
    algorithms: [ALG],
  });
  return parseAccessClaims(payload);
}

export async function verifyRefreshToken(token: string): Promise<RefreshTokenClaims> {
  const key = await getPublicKey();
  const { payload } = await jwtVerify(token, key, {
    issuer: ISSUER,
    audience: REFRESH_AUDIENCE,
    algorithms: [ALG],
  });
  return parseRefreshClaims(payload);
}

function parseAccessClaims(payload: Record<string, unknown>): AccessTokenClaims {
  const sub = payload["sub"];
  const role = payload["role"];
  const jti = payload["jti"];
  const iat = payload["iat"];
  const exp = payload["exp"];
  if (typeof sub !== "string") throw new Error("access token: sub must be a string");
  if (typeof jti !== "string") throw new Error("access token: jti must be a string");
  if (typeof iat !== "number") throw new Error("access token: iat must be a number");
  if (typeof exp !== "number") throw new Error("access token: exp must be a number");
  const parsedRole = roleSchema.safeParse(role);
  if (!parsedRole.success) throw new Error("access token: role claim is not a known role");
  return {
    sub,
    role: parsedRole.data,
    jti,
    iat,
    exp,
    iss: ISSUER,
    aud: ACCESS_AUDIENCE,
  };
}

function parseRefreshClaims(payload: Record<string, unknown>): RefreshTokenClaims {
  const sub = payload["sub"];
  const jti = payload["jti"];
  const iat = payload["iat"];
  const exp = payload["exp"];
  if (typeof sub !== "string") throw new Error("refresh token: sub must be a string");
  if (typeof jti !== "string") throw new Error("refresh token: jti must be a string");
  if (typeof iat !== "number") throw new Error("refresh token: iat must be a number");
  if (typeof exp !== "number") throw new Error("refresh token: exp must be a number");
  return {
    sub,
    jti,
    iat,
    exp,
    iss: ISSUER,
    aud: REFRESH_AUDIENCE,
  };
}
