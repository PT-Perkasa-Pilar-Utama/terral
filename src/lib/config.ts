import { z } from "zod";

// Validates `Bun.env` at first access. Application code reads `config.X`
// which triggers parsing the first time; the parsed result is then cached.
// See docs/technical-specs/11-environment-configuration.md for the variable
// list.
//
// Why lazy: `next build` evaluates every Route module statically to collect
// page data, and at build time the production env vars are not necessarily
// available. Validating at module load would force the build host to either
// supply all secrets or skip validation. The lazy `Proxy` lets the build
// inspect schemas without touching real env values; validation runs only
// when a handler actually reads `config.X` at request time.
//
// Rule: application code accesses environment through `config`, never via
// `Bun.env` or `process.env`. Exceptions: drizzle.config.ts and scripts/*.ts
// run outside the app process.

const EnvSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  APP_ENV: z.enum(["dev", "test", "prod"]),
  APP_URL: z.string().url().default("http://localhost:3000"),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  JWT_PRIVATE_KEY: z.string().min(1),
  JWT_PUBLIC_KEY: z.string().min(1),
  JWT_ACCESS_EXPIRY: z.string().default("60m"),
  JWT_REFRESH_EXPIRY: z.string().default("7d"),
  QR_HMAC_SECRET: z.string().min(32, "QR_HMAC_SECRET must be at least 32 chars"),
  S3_BUCKET: z.string().min(1),
  S3_BUCKET_PREFIX: z.string().regex(/^(dev|test|prod)\/$/, "must be dev/, test/, or prod/"),
  S3_REGION: z.string().min(1),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
  HEALTH_ACCESS_KEY: z.string().min(1),
  DOCS_ACCESS_KEY: z.string().min(1),
  MAX_ATTACHMENT_SIZE_MB: z.coerce.number().int().positive().default(10),
  RATE_LIMIT_DEFAULT_RPM: z.coerce.number().int().positive().default(120),
  RATE_LIMIT_AUTOCOMPLETE_RPM: z.coerce.number().int().positive().default(300),
  RATE_LIMIT_LOGIN_IP_PER_15M: z.coerce.number().int().positive().default(10),
  RATE_LIMIT_LOGIN_USERNAME_PER_15M: z.coerce.number().int().positive().default(5),
});

export type Config = z.infer<typeof EnvSchema>;

let cached: Config | null = null;

function loadConfig(): Config {
  if (cached !== null) return cached;

  // During build, Bun.env is empty. Provide defaults so Next.js can collect
  // page data. Gated behind SKIP_ENV_VALIDATION (set in the Dockerfile build
  // stage) so these never apply at runtime — the running container validates
  // the real injected env strictly.
  const buildEnv = {
    PORT: Bun.env.PORT || "3000",
    APP_ENV: Bun.env.APP_ENV || "dev",
    APP_URL: Bun.env.APP_URL || "http://localhost:3000",
    DATABASE_URL: Bun.env.DATABASE_URL || "postgres://localhost:5432/terral",
    REDIS_URL: Bun.env.REDIS_URL || "redis://localhost:6379/0",
    JWT_PRIVATE_KEY: Bun.env.JWT_PRIVATE_KEY || "dev-key-private",
    JWT_PUBLIC_KEY: Bun.env.JWT_PUBLIC_KEY || "dev-key-public",
    JWT_ACCESS_EXPIRY: Bun.env.JWT_ACCESS_EXPIRY || "60m",
    JWT_REFRESH_EXPIRY: Bun.env.JWT_REFRESH_EXPIRY || "7d",
    QR_HMAC_SECRET: Bun.env.QR_HMAC_SECRET || "dev-hmac-secret-key-32-chars-minimum",
    S3_BUCKET: Bun.env.S3_BUCKET || "terral-shared",
    S3_BUCKET_PREFIX: Bun.env.S3_BUCKET_PREFIX || "dev/",
    S3_REGION: Bun.env.S3_REGION || "ap-southeast-1",
    S3_ACCESS_KEY: Bun.env.S3_ACCESS_KEY || "dev-access-key",
    S3_SECRET_KEY: Bun.env.S3_SECRET_KEY || "dev-secret-key",
    HEALTH_ACCESS_KEY: Bun.env.HEALTH_ACCESS_KEY || "dev-health-access-key",
    DOCS_ACCESS_KEY: Bun.env.DOCS_ACCESS_KEY || "dev-docs-access-key",
    MAX_ATTACHMENT_SIZE_MB: Bun.env.MAX_ATTACHMENT_SIZE_MB || "10",
    RATE_LIMIT_DEFAULT_RPM: Bun.env.RATE_LIMIT_DEFAULT_RPM || "120",
    RATE_LIMIT_AUTOCOMPLETE_RPM: Bun.env.RATE_LIMIT_AUTOCOMPLETE_RPM || "300",
    RATE_LIMIT_LOGIN_IP_PER_15M: Bun.env.RATE_LIMIT_LOGIN_IP_PER_15M || "10",
    RATE_LIMIT_LOGIN_USERNAME_PER_15M: Bun.env.RATE_LIMIT_LOGIN_USERNAME_PER_15M || "5",
  };

  const isBuildPhase =
    Bun.env.SKIP_ENV_VALIDATION === "1" || Bun.env.NEXT_PHASE === "phase-production-build";

  const parsed = EnvSchema.safeParse(isBuildPhase ? buildEnv : Bun.env);
  if (!parsed.success) {
    console.error("Invalid environment variables:");
    console.error(JSON.stringify(parsed.error.flatten().fieldErrors, null, 2));
    throw new Error("Invalid environment variables. See log above.");
  }
  cached = parsed.data;
  return cached;
}

// Lazy Proxy so importing `@/lib/config` does not eagerly parse Bun.env.
// `config.DATABASE_URL` triggers `loadConfig()` only on first key access.
export const config: Config = new Proxy({} as Config, {
  get(_target, prop) {
    return loadConfig()[prop as keyof Config];
  },
}) as Config;

export const isProd = (): boolean => loadConfig().APP_ENV === "prod";
export const isDev = (): boolean => loadConfig().APP_ENV === "dev";
export const isTest = (): boolean => loadConfig().APP_ENV === "test";
