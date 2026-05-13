// Shared column constructors. Underscore-prefixed so the schema/index barrel
// does not accidentally re-export it as a table.
import { uuid, timestamp } from "drizzle-orm/pg-core";

// Every mutable table has `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`,
// `created_at`, and `updated_at` per docs/technical-specs/06-data-model.md.
export const id = (): ReturnType<typeof uuid> => uuid("id").primaryKey().defaultRandom();

export const createdAt = (): ReturnType<typeof timestamp> =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const updatedAt = (): ReturnType<typeof timestamp> =>
  timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();
