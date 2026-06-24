import type { SQL } from "bun";

export const DEV_SEED_REQUIRED_TABLES = [
  "users",
  "suppliers",
  "vehicle_categories",
  "categories",
  "customers",
  "materials",
  "locations",
  "vehicles",
  "drivers",
  "travel_allowance_rates",
] as const;

export const PROD_SEED_REQUIRED_TABLES = ["users", "categories"] as const;

export async function missingTables(client: SQL, tableNames: readonly string[]): Promise<string[]> {
  const missing: string[] = [];
  for (const tableName of tableNames) {
    const result = await client<{ exists: boolean }[]>`
      select to_regclass(${`public.${tableName}`}) is not null as exists
    `;
    const first = result[0];
    if (!first?.exists) {
      missing.push(tableName);
    }
  }
  return missing;
}

export async function assertTablesExist(
  client: SQL,
  tableNames: readonly string[],
  context: string,
): Promise<void> {
  const missing = await missingTables(client, tableNames);
  if (missing.length === 0) {
    return;
  }

  console.error(
    `${context} failed because required database tables are missing: ${missing.join(", ")}.`,
  );
  console.error(
    "Run migrations before seeding or verify migration history matches the database schema.",
  );
  console.error("");
  console.error("Local:");
  console.error("  bun run db:migrate");
  console.error("  bun run db:seed");
  console.error("");
  console.error("Container:");
  console.error("  bun dist/db/migrate.js");
  console.error("  bun dist/db/seed-dev.js");
  process.exit(1);
}
