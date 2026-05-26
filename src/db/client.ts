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

const createSql = (): SQL => new SQL(config.DATABASE_URL);
const createDb = () => drizzle({ client: sql, schema, casing: "snake_case" });

type SqlClient = ReturnType<typeof createSql>;
type DbClient = ReturnType<typeof createDb>;

let sqlClient: SqlClient | null = null;
let dbClient: DbClient | null = null;

const getSql = (): SqlClient => {
  sqlClient ??= createSql();
  return sqlClient;
};

const getDb = (): DbClient => {
  dbClient ??= createDb();
  return dbClient;
};

export const sql = new Proxy(function () {} as unknown as SqlClient, {
  apply(_target, _thisArg, argArray) {
    return Reflect.apply(
      getSql() as unknown as (...args: unknown[]) => unknown,
      getSql(),
      argArray,
    );
  },
  get(_target, prop, receiver) {
    return Reflect.get(getSql(), prop, receiver);
  },
}) as SqlClient;

export const db = new Proxy({} as DbClient, {
  get(_target, prop, receiver) {
    return Reflect.get(getDb(), prop, receiver);
  },
}) as DbClient;

export type Database = DbClient;
export { schema };
