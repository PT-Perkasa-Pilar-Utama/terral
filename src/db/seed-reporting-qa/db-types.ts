import type { drizzle } from "drizzle-orm/bun-sql";
import type * as schema from "../schema";

export type SeedDb = ReturnType<typeof drizzle<typeof schema>>;

export type SeedTx = Parameters<Parameters<SeedDb["transaction"]>[0]>[0];
