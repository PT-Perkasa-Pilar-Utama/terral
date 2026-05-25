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
  MAX_ATTACHMENT_SIZE_MB: z.coerce.number().int().positive().default(10),
  RATE_LIMIT_DEFAULT_RPM: z.coerce.number().int().positive().default(120),
  RATE_LIMIT_AUTOCOMPLETE_RPM: z.coerce.number().int().positive().default(300),
  RATE_LIMIT_LOGIN_IP_PER_15M: z.coerce.number().int().positive().default(10),
});

export type Config = z.infer<typeof EnvSchema>;

let cached: Config | null = null;

function loadConfig(): Config {
  if (cached !== null) return cached;
  const parsed = EnvSchema.safeParse(Bun.env);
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
