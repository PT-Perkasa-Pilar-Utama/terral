import { drizzle } from "drizzle-orm/bun-sql";
import { SQL } from "bun";
import { config } from "@/lib/config";
import * as schema from "./schema";

// Single shared Drizzle client. Per docs/CODING_STANDARD §5 and the test
// pattern in the developer-pre-pr-checklist skill, this module is the ONLY
// mock target in unit tests — never mock services or repositories.
//
// We use `Bun.SQL` underneath via `drizzle-orm/bun-sql`. Connection pooling
// and prepared-statement caching are handled by the Bun driver.

export const sql = new SQL(config.DATABASE_URL);

export const db = drizzle({ client: sql, schema, casing: "snake_case" });

export type Database = typeof db;
export { schema };
