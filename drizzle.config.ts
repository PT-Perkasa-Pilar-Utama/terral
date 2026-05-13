import { defineConfig } from "drizzle-kit";

// drizzle-kit runs outside the app process (CLI) and may be invoked under
// either Bun or Node, so it reads `process.env` directly per the env-config
// exception. Application code must go through `@/lib/config` instead.
const databaseUrl = process.env["DATABASE_URL"];
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
}

export default defineConfig({
  schema: "./src/db/schema/index.ts",
  out: "./src/db/migrations",
  dialect: "postgresql",
  dbCredentials: { url: databaseUrl },
  strict: true,
  verbose: true,
});
